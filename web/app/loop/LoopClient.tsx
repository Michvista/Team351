'use client'
import { useMemo, useState } from 'react'
import { CartesianGrid, Line, ComposedChart, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts'
import { LoopDiagram, type LoopEdge, type LoopNode } from '@/components/charts/LoopDiagram'
import { TipBox } from '@/components/charts/Tip'
import { axis, grid } from '@/components/charts/theme'
import { ChartFrame, SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { Formula } from '@/components/ui/Formula'
import { Segmented } from '@/components/ui/Segmented'
import { corr, num } from '@/lib/format'
import type { LoopData } from '@/lib/types'

const NODE_EDGE: Record<LoopNode, LoopEdge> = { queue: 'queue_burnout', burnout: 'burnout_vacancy', vacancy: 'vacancy_capacity', capacity: 'capacity_queue' }

function evidence(loop: LoopData, k: LoopEdge) {
  const ll = Object.fromEntries(loop.lead_lag.map((x) => [x.key, x]))
  const w = Object.fromEntries(loop.models.wait.coefficients.map((c) => [c.term, c]))
  const e = Object.fromEntries(loop.models.ed.coefficients.map((c) => [c.term, c]))
  const wr = loop.within_region
  switch (k) {
    case 'queue_burnout':
      return { title: 'Queue grows, then staff burn out', big: corr(ll.queue_to_burnout.r), unit: 'r, next year',
        body: `When a region's wait grew in one year, its burnout tended to rise the following year (r = ${corr(ll.queue_to_burnout.r)}). The reverse order is much weaker (r = ${corr(ll.burnout_to_queue.r)}), so the queue tends to move first. Within a single year, burnout and waits move together at r = ${corr(wr.burnout_wait)}.`,
        method: `Year on year change in each region's mean elective wait, correlated with the next year's change in its burnout index. ${ll.queue_to_burnout.n.toLocaleString('en-GB')} region year pairs.` }
    case 'burnout_vacancy':
      return { title: 'Burnt out staff leave posts empty', big: corr(wr.vacancy_burnout), unit: 'r, within region',
        body: `In years when a region's burnout was above its own average, its vacancy rate was too (r = ${corr(wr.vacancy_burnout)}). Across all regions, without removing each region's average, r = ${corr(wr.vacancy_burnout_overall)}. Neither leads the other by a year, so this link has no time order.`,
        method: 'Each region’s own mean removed from vacancy and burnout, then correlated across 1,484 region survey years.' }
    case 'vacancy_capacity':
      return { title: 'Empty posts shrink capacity', big: corr(wr.vacancy_wait), unit: 'r with waits',
        body: `Vacancy rises went with longer waits inside each region (r = ${corr(wr.vacancy_wait)}) and lower ED performance (r = ${corr(wr.vacancy_ed)}). Holding the other factors fixed, each extra point of vacancy was associated with ${num(w.vacancy_rate_pct.coef, 3)} more weeks of wait (90% range ${num(w.vacancy_rate_pct.lo, 3)} to ${num(w.vacancy_rate_pct.hi, 3)}, p = ${num(w.vacancy_rate_pct.p, 3)}).`,
        method: 'Within region correlation, and the vacancy coefficient from the fixed effects model of elective waits.' }
    case 'capacity_queue':
      return { title: 'Less capacity, a longer queue', big: num(w.nurses_per_1000.coef, 2), unit: 'weeks per nurse per 1,000',
        body: `Regions that gained nurses saw shorter waits: one more nurse per 1,000 people was associated with ${num(Math.abs(w.nurses_per_1000.coef), 2)} fewer weeks (p = ${num(w.nurses_per_1000.p, 3)}) and ${num(e.nurses_per_1000.coef, 2)} more ED points. Spend showed no clear link (p = ${num(w.log_spend.p, 2)}).`,
        method: 'Nurse and spend coefficients from the fixed effects models, region and year effects removed, errors clustered by country.' }
  }
}

export function LoopExplorer({ loop, labels }: { loop: LoopData; labels: Record<LoopEdge, string> }) {
  const [sel, setSel] = useState<LoopEdge>('queue_burnout')
  const ev = evidence(loop, sel)
  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      <div className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-6">
        <p className="text-small text-slate-500">Select an arrow or a box to see the number behind it.</p>
        <LoopDiagram labels={labels} selected={sel} onSelect={(k) => setSel(k in NODE_EDGE ? NODE_EDGE[k as LoopNode] : (k as LoopEdge))} />
        <p className="text-foot italic text-muted">{SYNTHETIC_NOTICE}</p>
      </div>
      <aside aria-live="polite" className="flex flex-col rounded-card border border-line bg-surface p-6 shadow-card">
        <p className="eyebrow">Evidence</p>
        <h2 className="mt-2 font-display text-h2 text-ink-500">{ev.title}</h2>
        <p className="mt-4 font-mono text-kpi tnum text-ink-500">{ev.big}</p>
        <p className="mt-1 text-small text-slate-500">{ev.unit}</p>
        <p className="mt-4 text-body text-slate-700">{ev.body}</p>
        <div className="mt-auto pt-6"><Formula label="Method"><p>{ev.method}</p><p>Associations in simulated data, not proof of cause.</p></Formula></div>
      </aside>
    </div>
  )
}

const YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024]
// Ink ramp, light to dark, one step per survey year.
const YEAR_FILL = ['#B2C0C3', '#9DB0B4', '#82999D', '#5A7B80', '#2F5C63', '#0E3B43', '#071E22']

export function VacancyScatter({ points, fit, r, rWithin }: { points: LoopData['scatter']; fit: { slope: number; intercept: number }; r: number; rWithin: number }) {
  const [year, setYear] = useState<string>('all')
  const xs = points.map((p) => p.v)
  const x0 = Math.min(...xs), x1 = Math.max(...xs)
  const line = [{ v: x0, fit: fit.intercept + fit.slope * x0 }, { v: x1, fit: fit.intercept + fit.slope * x1 }]
  const groups = useMemo(() => YEARS.map((y) => ({ y, pts: points.filter((p) => p.y === y) })), [points])
  return (
    <ChartFrame
      title="When posts sit empty, is burnout higher?"
      subtitle="Vacancy rate against burnout index, every region and survey year, 2018 to 2024 (1,484 points)."
      actions={<Segmented label="Year" value={year} onChange={setYear} options={[{ value: 'all', label: 'All' }, ...['2019', '2022', '2024'].map((y) => ({ value: y, label: y }))]} />}
      note={
        <div className="space-y-3">
          <p className="text-small text-slate-700">Across all points r = <span className="font-mono">{corr(r)}</span>. Inside each region, removing its own average, r = <span className="font-mono">{corr(rWithin)}</span>. The line is the least squares fit: burnout rises {num(fit.slope, 2)} points for each extra point of vacancy.</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-foot text-slate-500">{YEARS.map((y, i) => <li key={y} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: YEAR_FILL[i] }} />{y}</li>)}</ul>
        </div>
      }
    >
      <div className="h-[340px] w-full">
        <ResponsiveContainer>
          <ComposedChart margin={{ top: 8, right: 12, bottom: 16, left: -4 }}>
            <CartesianGrid {...grid} />
            <XAxis type="number" dataKey="v" {...axis} domain={['dataMin', 'dataMax']} tickFormatter={(v: number) => `${num(v)}%`} label={{ value: 'Vacancy rate, %', position: 'insideBottom', offset: -10, fill: '#5B6770', fontSize: 12 }} />
            <YAxis type="number" dataKey="b" {...axis} width={44} domain={['dataMin - 2', 'dataMax + 2']} tickFormatter={(v: number) => num(v)} label={{ value: 'Burnout', angle: -90, position: 'insideLeft', offset: 14, fill: '#5B6770', fontSize: 12 }} />
            {groups.map((g, i) => (
              <Scatter key={g.y} data={g.pts} isAnimationActive={false}
                fill={year === 'all' || String(g.y) === year ? YEAR_FILL[i] : '#E5E7E8'}
                fillOpacity={year === 'all' ? 0.7 : String(g.y) === year ? 0.95 : 0.6}
                shape={(p: { cx?: number; cy?: number; fill?: string; fillOpacity?: number }) => <circle cx={p.cx} cy={p.cy} r={2.6} fill={p.fill} fillOpacity={p.fillOpacity} />} />
            ))}
            <Line data={line} dataKey="fit" stroke="#D9573B" strokeWidth={2.5} dot={false} isAnimationActive={false} legendType="none" />
            <Tooltip cursor={false} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as { v: number; b: number; y: number; c: string } | undefined
              if (!active || !p || p.c === undefined) return null
              return <TipBox title={`${p.c}, ${p.y}`} rows={[{ label: 'Vacancy', value: `${num(p.v, 1)}%` }, { label: 'Burnout', value: num(p.b, 1) }]} />
            }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  )
}
