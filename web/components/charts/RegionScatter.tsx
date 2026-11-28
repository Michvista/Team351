'use client'
import { motion } from 'framer-motion'
import { scaleLinear } from 'd3-scale'
import { useMemo, useRef, useState } from 'react'
import { AnimatedNumber } from '@/components/motion/AnimatedNumber'
import { TimeScrubber } from '@/components/motion/TimeScrubber'
import { useTimeline } from '@/components/motion/useTimeline'
import { corr, num } from '@/lib/format'
import { INCOME_COLOR, INCOME_ORDER } from './theme'

type P = { v: number; b: number; y: number; c: string; r: string }
const W = 760, H = 380, M = { t: 12, r: 16, b: 40, l: 48 }
const YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024]

function fit(pts: P[]) {
  const n = pts.length, mx = pts.reduce((s, p) => s + p.v, 0) / n, my = pts.reduce((s, p) => s + p.b, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  for (const p of pts) { sxy += (p.v - mx) * (p.b - my); sxx += (p.v - mx) ** 2; syy += (p.b - my) ** 2 }
  return { slope: sxy / sxx, intercept: my - (sxy / sxx) * mx, r: sxy / Math.sqrt(sxx * syy) }
}

/**
 * Every region as a dot that moves from survey year to survey year (vacancy across, burnout up).
 * The nearest dot to the pointer is picked, so there is no pinpoint to hit; its path across all
 * seven years is drawn while it is picked.
 */
export function RegionScatter({ points, income }: { points: P[]; income: Record<string, string> }) {
  const t = useTimeline(YEARS.length, { stepMs: 900 })
  const year = YEARS[t.index]
  const [pick, setPick] = useState<string | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const x = scaleLinear().domain([0, 27]).range([M.l, W - M.r]).nice()
  const y = scaleLinear().domain([50, 90]).range([H - M.b, M.t]).nice()
  const byYear = useMemo(() => YEARS.map((yr) => points.filter((p) => p.y === yr)), [points])
  const cur = byYear[t.index]
  const f = fit(cur)
  const trail = pick ? points.filter((p) => p.r === pick).sort((a, b) => a.y - b.y) : []
  const picked = pick ? cur.find((p) => p.r === pick) : null

  const nearest = (clientX: number, clientY: number) => {
    const el = svg.current; if (!el) return
    const rc = el.getBoundingClientRect()
    const px = ((clientX - rc.left) / rc.width) * W, py = ((clientY - rc.top) / rc.height) * H
    let best: P | null = null, bd = Infinity
    for (const p of cur) { const d = (x(p.v) - px) ** 2 + (y(p.b) - py) ** 2; if (d < bd) { bd = d; best = p } }
    setPick(best && bd < 900 ? best.r : null)
  }

  return (
    <figure className="min-w-0 border-t-2 border-ink-500 pt-4">
      <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[1fr_380px] lg:items-end">
        <figcaption>
          <h3 className="text-h3 text-ink-500">When posts sit empty, is burnout higher? Watch 212 regions move</h3>
          <p className="mt-1 text-small text-slate-500">Vacancy rate against burnout index, one dot per region, each survey year 2018 to 2024. Point at a dot to follow it.</p>
        </figcaption>
        <TimeScrubber labels={YEARS.map(String)} index={t.index} playing={t.playing} onToggle={t.toggle} onSeek={t.seek} tickEvery={1} tickFormat={(l) => l} label="Survey year" />
      </div>
      <div className="relative mt-5">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none" role="img"
          aria-label={`Vacancy against burnout in ${year}, 212 regions, correlation ${corr(f.r)}`}
          onPointerMove={(e) => nearest(e.clientX, e.clientY)} onPointerDown={(e) => nearest(e.clientX, e.clientY)} onPointerLeave={() => setPick(null)}>
          {y.ticks(5).map((v) => <g key={v}><line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="#D9D4CA" /><text x={M.l - 8} y={y(v) + 4} textAnchor="end" fontSize={9} fill="#5B6770" fontFamily="var(--font-mono)">{v}</text></g>)}
          {x.ticks(6).map((v) => <text key={v} x={x(v)} y={H - M.b + 18} textAnchor="middle" fontSize={9} fill="#5B6770" fontFamily="var(--font-mono)">{v}%</text>)}
          <text x={(M.l + W - M.r) / 2} y={H - 4} textAnchor="middle" fontSize={11} fill="#5B6770">Vacancy rate</text>
          <text transform={`translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill="#5B6770">Burnout index</text>
          <motion.line initial={false} animate={{ y1: y(f.intercept + f.slope * x.domain()[0]), y2: y(f.intercept + f.slope * x.domain()[1]) }} x1={x(x.domain()[0])} x2={x(x.domain()[1])} stroke="#0E3B43" strokeWidth={1.5} strokeOpacity={0.5} transition={{ duration: 0.8 }} />
          {cur.map((p) => (
            <motion.circle key={p.r} r={pick === p.r ? 7 : 4.5} initial={false} animate={{ cx: x(p.v), cy: y(p.b) }} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              fill={INCOME_COLOR[income[p.c]] ?? '#5B6770'} fillOpacity={pick && pick !== p.r ? 0.25 : 0.8} stroke="#FFFFFF" strokeWidth={pick === p.r ? 2 : 0.8} />
          ))}
          {trail.length ? <polyline points={trail.map((p) => `${x(p.v)},${y(p.b)}`).join(' ')} fill="none" stroke="#0E3B43" strokeWidth={1.5} strokeDasharray="3 3" /> : null}
          {trail.map((p) => <text key={p.y} x={x(p.v) + 7} y={y(p.b) - 6} fontSize={9} fill="#0E3B43" fontFamily="var(--font-mono)">{String(p.y).slice(2)}</text>)}
        </svg>
        {picked ? (
          <div className="pointer-events-none absolute right-2 top-2 rounded-tip bg-ink-500 px-3 py-2 text-tip text-white">
            <p className="font-semibold">{picked.r}, {year}</p>
            <p className="font-mono">Vacancy {num(picked.v, 1)}% · Burnout {num(picked.b, 1)}</p>
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-foot text-slate-500">
          {INCOME_ORDER.map((g) => <li key={g} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: INCOME_COLOR[g] }} />{g}</li>)}
        </ul>
        <p className="text-small text-slate-700">In {year}: r = <AnimatedNumber value={f.r} format={(v) => num(v, 2)} className="font-mono" />, burnout rises <AnimatedNumber value={f.slope} format={(v) => num(v, 2)} className="font-mono" /> points per point of vacancy.</p>
      </div>
      <p className="mt-3 text-foot italic text-muted">Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence.</p>
    </figure>
  )
}
