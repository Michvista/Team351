'use client'
import { AnimatePresence, motion } from 'framer-motion'
import { scaleLinear, scaleLog } from 'd3-scale'
import { line as d3line } from 'd3-shape'
import { useRef, useState } from 'react'
import { num } from '@/lib/format'
import type { FrontierCountry } from '@/lib/types'
import { INCOME_COLOR } from './theme'

const W = 760, H = 400, M = { t: 16, r: 24, b: 44, l: 52 }
// Lines draw themselves in: the path length is normalised to 1 and the dash offset runs from 1 to 0.

/**
 * Spend (log) against the care score. Pointing at a system draws lines to the efficient systems
 * it is benchmarked against, so the reader sees who it is being compared with.
 */
export function FrontierPlot({ countries, lines, mode, groups }: {
  countries: FrontierCountry[]; lines: { g: string; pts: { x: number; y: number }[]; color: string }[]; mode: 'global' | 'within'; groups: string[]
}) {
  const [pick, setPick] = useState<string | null>('GBR')
  const svg = useRef<SVGSVGElement>(null)
  const x = scaleLog().domain([20, 16000]).range([M.l, W - M.r])
  const y = scaleLinear().domain([0.6, 1]).range([H - M.b, M.t])
  const shown = countries.filter((c) => groups.includes(c.income_group))
  const byIso = Object.fromEntries(countries.map((c) => [c.iso3, c]))
  const score = (c: FrontierCountry) => (mode === 'global' ? c.score : c.score_within)
  const p = pick ? byIso[pick] : null
  const peers = p ? (mode === 'global' ? p.peers : p.peers_within).map((i) => byIso[i]).filter(Boolean) : []
  const path = d3line<{ x: number; y: number }>().x((d) => x(d.x)).y((d) => y(d.y))

  const nearest = (cx: number, cy: number) => {
    const el = svg.current; if (!el) return
    const r = el.getBoundingClientRect(); const px = ((cx - r.left) / r.width) * W, py = ((cy - r.top) / r.height) * H
    let best: string | null = null, bd = Infinity
    for (const c of shown) { const d = (x(c.spend) - px) ** 2 + (y(c.output_score) - py) ** 2; if (d < bd) { bd = d; best = c.iso3 } }
    if (best && bd < 1600) setPick(best)
  }

  return (
    <div className="relative">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none" role="img" aria-label="Spend per person against care score for 32 systems"
        onPointerMove={(e) => nearest(e.clientX, e.clientY)} onPointerDown={(e) => nearest(e.clientX, e.clientY)}>
        {[0.6, 0.7, 0.8, 0.9, 1].map((v) => <g key={v}><line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="#D9D4CA" /><text x={M.l - 8} y={y(v) + 4} textAnchor="end" fontSize={9} fill="#5B6770" fontFamily="var(--font-mono)">{num(v, 1)}</text></g>)}
        {[30, 100, 300, 1000, 3000, 10000].map((v) => <text key={v} x={x(v)} y={H - M.b + 18} textAnchor="middle" fontSize={9} fill="#5B6770" fontFamily="var(--font-mono)">{num(v)}</text>)}
        <text x={(M.l + W - M.r) / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="#5B6770">Spend per person, USD (log scale)</text>
        <text transform={`translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill="#5B6770">Care score</text>
        <AnimatePresence>
          {lines.map((l) => (
            <motion.path key={`${mode}-${l.g}`} d={path(l.pts) ?? ''} fill="none" stroke={l.color} strokeWidth={2}
              pathLength={1} strokeDasharray="1 1" initial={{ strokeDashoffset: 1, opacity: 0 }} animate={{ strokeDashoffset: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: 'easeInOut' }} />
          ))}
        </AnimatePresence>
        {p ? peers.map((q) => (
          <motion.line key={`${mode}-${p.iso3}-${q.iso3}`} x1={x(p.spend)} y1={y(p.output_score)}
            stroke="#0E3B43" strokeWidth={1.2} opacity={0.8} initial={{ x2: x(p.spend), y2: y(p.output_score) }} animate={{ x2: x(q.spend), y2: y(q.output_score) }} transition={{ duration: 0.45, ease: 'easeOut' }} />
        )) : null}
        {shown.map((c) => {
          const col = INCOME_COLOR[c.income_group]
          const eff = score(c) >= 0.999
          const on = pick === c.iso3 || peers.some((q) => q.iso3 === c.iso3)
          return (
            <g key={c.iso3}>
              <motion.circle cx={x(c.spend)} cy={y(c.output_score)} initial={false} animate={{ r: pick === c.iso3 ? 8 : 5.5, fill: eff ? col : '#FFFFFF' }} stroke={col} strokeWidth={2} transition={{ duration: 0.35 }} />
              {on || eff ? <text x={x(c.spend) + 9} y={y(c.output_score) + 4} fontSize={9.5} fill={on ? '#0E3B43' : '#5B6770'} fontWeight={on ? 600 : 400} fontFamily="var(--font-mono)">{c.iso3}</text> : null}
            </g>
          )
        })}
      </svg>
      {p ? (
        <div className="mt-2 text-small text-slate-700" aria-live="polite">
          <strong className="font-semibold text-ink-500">{p.name}</strong>: efficiency {num(score(p), 2)}, spend {num(p.spend)} USD per person.{' '}
          {peers.length ? <>Benchmarked against {peers.map((q) => q.name).join(', ')}.</> : <>On the frontier: no system matches its results with fewer inputs.</>}
        </div>
      ) : null}
    </div>
  )
}
