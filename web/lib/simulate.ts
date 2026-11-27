import type { Lever, SimCountry, SimulatorData } from './types'

export interface Moves { vacancy: number; nurses: number; beds: number }
export interface Range { mid: number; lo: number; hi: number }

const LEVER: Record<keyof Moves, Lever> = { vacancy: 'vacancy_rate_pct', nurses: 'nurses_per_1000', beds: 'beds_per_1000' }

/**
 * Projected change from the fixed effects coefficients. The range multiplies each move by the ends
 * of its 90% interval, so it widens as the move grows and is exactly zero when every slider is at zero.
 */
export function effect(sim: SimulatorData, outcome: 'wait' | 'ed', moves: Partial<Moves>): Range {
  let mid = 0, lo = 0, hi = 0
  for (const k of Object.keys(moves) as (keyof Moves)[]) {
    const m = moves[k] ?? 0
    if (m === 0) continue
    const c = sim.coefficients[outcome][LEVER[k]]
    mid += c.coef * m
    const a = c.lo * m, b = c.hi * m
    lo += Math.min(a, b)
    hi += Math.max(a, b)
  }
  return { mid, lo, hi }
}

/** Extra beds per 1,000 into beds, occupied bed days and yearly footprint. */
export function bedFootprint(sim: SimulatorData, c: SimCountry, dBedsPer1000: number) {
  const beds = dBedsPer1000 * c.population_thousands
  const bedDays = beds * 365 * sim.occupancy
  const factor = (k: string) => {
    const f = sim.factors.find((x) => x.key === k)!
    return c.income_group === 'High income' ? f.value : f.value_lower_income
  }
  return { beds, bedDays, carbonKg: bedDays * factor('carbon_kg'), wasteKg: bedDays * factor('waste_kg'), energyKwh: bedDays * factor('energy_kwh'), waterL: bedDays * factor('water_l') }
}

/** Patient weeks: change in wait times the people admitted each year. Negative change means weeks given back. */
export const patientWeeks = (c: SimCountry, dWait: number) => -dWait * c.admissions
