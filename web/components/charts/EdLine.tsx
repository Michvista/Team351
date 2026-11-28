'use client'
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { num } from '@/lib/format'
import { C, axis, grid } from './theme'
import { TipBox } from './Tip'

/** ED 4 hour % by quarter with the acute phase shaded, the 2019 level and the low point labelled on the chart. */
export function EdLine({ data, low, base2019 }: { data: { q: string; v: number }[]; low: { quarter: string; value: number }; base2019: number }) {
  return (
    <div className="h-[300px] w-full sm:h-[360px]">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 24, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid {...grid} />
          <ReferenceArea x1="2020 Q2" x2="2021 Q3" fill={C.teal100} fillOpacity={1} label={{ value: 'Acute phase', position: 'insideTop', fill: C.slate, fontSize: 12 }} />
          <XAxis dataKey="q" {...axis} interval={3} tickFormatter={(q: string) => q.slice(0, 4)} />
          <YAxis {...axis} width={44} domain={[60, 85]} ticks={[60, 65, 70, 75, 80, 85]} tickFormatter={(v: number) => `${v}%`} />
          <ReferenceLine y={base2019} stroke={C.teal} strokeWidth={1.5} label={{ value: `2019 level, ${num(base2019, 1)}%`, position: 'insideTopRight', fill: C.teal, fontSize: 12 }} />
          <Line dataKey="v" stroke={C.ink} strokeWidth={2.5} dot={false} isAnimationActive={false} />
          <ReferenceDot x={low.quarter} y={low.value} r={5} fill={C.coral} stroke="#FFFFFF" strokeWidth={2}
            label={{ value: `${low.quarter}: ${num(low.value, 1)}%`, position: 'bottom', fill: C.coral700, fontSize: 13, fontWeight: 600 }} />
          <Tooltip cursor={{ stroke: C.slate, strokeWidth: 1 }} content={({ active, payload }) => {
            const p = payload?.[0]?.payload as { q: string; v: number } | undefined
            return active && p ? <TipBox title={p.q} rows={[{ label: 'Seen within 4 hours', value: `${num(p.v, 1)}%` }]} /> : null
          }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
