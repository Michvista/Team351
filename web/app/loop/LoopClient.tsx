'use client'
import { useState } from 'react'
import { LoopDiagram, type LoopEdge, type LoopNode } from '@/components/charts/LoopDiagram'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { Formula } from '@/components/ui/Formula'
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
        body: `Regions that gained nurses saw shorter waits: one more nurse per 1,000 people was associated with ${num(Math.abs(w.nurses_per_1000.coef), 2)} fewer weeks (p = ${num(w.nurses_per_1000.p, 3)}); its link with ED times is weaker and uncertain (p = ${num(e.nurses_per_1000.p, 3)}). Spend showed no clear link (p = ${num(w.log_spend.p, 2)}).`,
        method: 'Nurse and spend coefficients from the fixed effects models, region and year effects removed, errors clustered by country.' }
  }
}

export function LoopExplorer({ loop, labels }: { loop: LoopData; labels: Record<LoopEdge, string> }) {
  const [sel, setSel] = useState<LoopEdge>('queue_burnout')
  const ev = evidence(loop, sel)
  return (
    <div className="grid gap-8 border-t-2 border-ink-500 pt-4 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
      <div>
        <p className="text-small text-slate-500">Select an arrow or a box to see the number behind it.</p>
        <LoopDiagram labels={labels} selected={sel} onSelect={(k) => setSel(k in NODE_EDGE ? NODE_EDGE[k as LoopNode] : (k as LoopEdge))} />
        <p className="text-foot italic text-muted">{SYNTHETIC_NOTICE}</p>
      </div>
      <aside aria-live="polite" className="flex flex-col lg:border-l lg:border-line lg:pl-10">
        <h2 className="font-display text-h2 text-ink-500">{ev.title}</h2>
        <p className="mt-4 font-mono text-kpi tnum text-ink-500">{ev.big}</p>
        <p className="mt-1 text-small text-slate-500">{ev.unit}</p>
        <p className="mt-4 text-body text-slate-700">{ev.body}</p>
        <div className="mt-auto pt-6"><Formula label="Method"><p>{ev.method}</p><p>Associations in simulated data, not proof of cause.</p></Formula></div>
      </aside>
    </div>
  )
}
