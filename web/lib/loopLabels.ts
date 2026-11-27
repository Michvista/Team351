import type { LoopEdge } from '@/components/charts/LoopDiagram'
import type { LoopData } from './types'
import { corr, num } from './format'

/** The number printed on each arrow, taken straight from loop.json. */
export function loopLabels(loop: LoopData): Record<LoopEdge, string> {
  const lag = loop.lead_lag.find((x) => x.key === 'queue_to_burnout')!.r
  const nurses = loop.models.wait.coefficients.find((c) => c.term === 'nurses_per_1000')!
  return {
    queue_burnout: `r = ${corr(lag)}, next year`,
    burnout_vacancy: `r = ${corr(loop.within_region.vacancy_burnout)}`,
    vacancy_capacity: `r = ${corr(loop.within_region.vacancy_wait)} with waits`,
    capacity_queue: `${num(nurses.coef, 2)} wk per nurse`,
  }
}
