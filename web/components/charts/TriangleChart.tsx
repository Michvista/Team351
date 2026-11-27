'use client'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Triangle } from '@/lib/types'
import { num } from '@/lib/format'
import { C, axis, grid } from './theme'
import { TipBox } from './Tip'

/**
 * The resilience triangle. The teal band marks the 2018 to 2019 baseline period, the teal rule is
 * the level to return to, and the coral area is lost capacity from 2020 Q2.
 */
export function TriangleChart({ t, quarters, metric, height = 260 }: { t: Triangle; quarters: string[]; metric: 'ed' | 'wait'; height?: number }) {
  const sign = metric === 'ed' ? -1 : 1
  const unit = metric === 'ed' ? '%' : ' wk'
  const data = t.series.map((v, i) => {
    const worse = sign * (v - t.baseline) > 0 && i >= 9
    return { q: quarters[i], v, lost: worse ? [Math.min(v, t.baseline), Math.max(v, t.baseline)] : [t.baseline, t.baseline] }
  })
  const vals = t.series.concat(t.baseline)
  const pad = (Math.max(...vals) - Math.min(...vals)) * 0.12
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid {...grid} />
          <ReferenceArea x1={quarters[0]} x2={quarters[7]} fill={C.teal100} fillOpacity={1} ifOverflow="hidden" />
          <XAxis dataKey="q" {...axis} interval={3} tickFormatter={(q: string) => q.slice(0, 4)} />
          <YAxis {...axis} width={44} domain={[Math.floor(Math.min(...vals) - pad), Math.ceil(Math.max(...vals) + pad)]} tickFormatter={(v: number) => num(v)} />
          <ReferenceLine y={t.baseline} stroke={C.teal} strokeWidth={1.5} />
          <Area dataKey="lost" stroke="none" fill={C.coral300} fillOpacity={1} isAnimationActive={false} />
          <Line dataKey="v" stroke={C.ink} strokeWidth={2.5} dot={false} isAnimationActive={false} />
          <Line dataKey={(d: { v: number; lost: number[] }) => (d.lost[0] !== d.lost[1] ? d.v : null)} stroke={C.coral} strokeWidth={2.5} dot={false} connectNulls={false} isAnimationActive={false} />
          <Tooltip
            cursor={{ stroke: C.slate, strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const p = payload[0].payload as { q: string; v: number }
              const gap = sign * (p.v - t.baseline)
              return <TipBox title={p.q} rows={[
                { label: 'Value', value: `${num(p.v, 1)}${unit}` },
                { label: 'Baseline', value: `${num(t.baseline, 1)}${unit}` },
                { label: 'Gap', value: `${num(Math.abs(gap), 1)}${unit} ${gap > 0 ? 'worse' : 'better'}` },
              ]} />
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function TriangleLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-foot text-slate-500">
      <li className="flex items-center gap-2"><span className="h-3 w-4 bg-teal-100" aria-hidden /> Baseline period, 2018 to 2019</li>
      <li className="flex items-center gap-2"><span className="h-0.5 w-4 bg-teal-500" aria-hidden /> Baseline level</li>
      <li className="flex items-center gap-2"><span className="h-3 w-4 bg-coral-300" aria-hidden /> Lost capacity</li>
    </ul>
  )
}
