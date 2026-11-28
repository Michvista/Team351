'use client'
import { motion } from 'framer-motion'
import { scaleLinear } from 'd3-scale'
import { line as d3line } from 'd3-shape'
import { useId, useRef } from 'react'

const W = 360, H = 170, M = { t: 14, r: 14, b: 22, l: 38 }

/**
 * A small line chart driven by a shared playhead. The full series sits behind as a faint ghost;
 * the drawn line is revealed up to the playhead by an animated clip. Pointer or touch anywhere on
 * the plot seeks the playhead, so several MiniLines act as one linked instrument.
 */
export function MiniLine({
  values, labels, index, onSeek, baseline, domain, color = '#0E3B43', band, format, unit, label,
}: {
  values: number[]; labels: string[]; index: number; onSeek: (i: number) => void; baseline?: number
  domain: [number, number]; color?: string; band?: [number, number]; format: (v: number) => string; unit: string; label: string
}) {
  const clip = useId().replace(/:/g, '')
  const svg = useRef<SVGSVGElement>(null)
  const x = scaleLinear().domain([0, values.length - 1]).range([M.l, W - M.r])
  const y = scaleLinear().domain(domain).range([H - M.b, M.t])
  const d = d3line<number>().x((_, i) => x(i)).y((v) => y(v))(values) ?? ''
  const ticks = y.ticks(3)

  const seekFrom = (clientX: number) => {
    const el = svg.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const vx = ((clientX - r.left) / r.width) * W
    onSeek(Math.round(x.invert(Math.max(M.l, Math.min(W - M.r, vx)))))
  }

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full touch-none select-none"
      role="img"
      aria-label={`${label}: ${format(values[index])}${unit} in ${labels[index]}`}
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); seekFrom(e.clientX) }}
      onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') seekFrom(e.clientX) }}
    >
      <defs>
        <clipPath id={clip}>
          <motion.rect x={0} y={0} height={H} initial={false} animate={{ width: x(index) + 1 }} transition={{ duration: 0.35, ease: 'easeOut' }} />
        </clipPath>
      </defs>
      {band ? <rect x={x(band[0])} y={M.t} width={x(band[1]) - x(band[0])} height={H - M.t - M.b} fill="#DBE8E9" /> : null}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="#D9D4CA" strokeWidth={1} />
          <text x={M.l - 6} y={y(t) + 3.5} textAnchor="end" fontSize={9} fill="#5B6770" fontFamily="var(--font-mono)">{format(t)}</text>
        </g>
      ))}
      {labels.map((l, i) => i % 8 === 0 ? <text key={l} x={x(i)} y={H - 6} textAnchor="middle" fontSize={9} fill="#5B6770" fontFamily="var(--font-mono)">{l.slice(0, 4)}</text> : null)}
      {baseline != null ? <line x1={M.l} x2={W - M.r} y1={y(baseline)} y2={y(baseline)} stroke="#1F6F78" strokeWidth={1.2} strokeDasharray="0" opacity={0.9} /> : null}
      <path d={d} fill="none" stroke="#CBCED1" strokeWidth={1.5} />
      <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" clipPath={`url(#${clip})`} />
      <motion.line initial={false} animate={{ x1: x(index), x2: x(index) }} transition={{ duration: 0.35, ease: 'easeOut' }} y1={M.t} y2={H - M.b} stroke="#0E3B43" strokeWidth={1} opacity={0.35} />
      <motion.circle initial={false} animate={{ cx: x(index), cy: y(values[index]) }} transition={{ duration: 0.35, ease: 'easeOut' }} r={5} fill={color} stroke="#FFFFFF" strokeWidth={2} />
      <rect x={M.l} y={0} width={W - M.l - M.r} height={H} fill="transparent" style={{ cursor: 'ew-resize' }} />
    </svg>
  )
}
