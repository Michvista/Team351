import type { Factor, WasteCountry } from './types'

/**
 * Re-derive the waste ledger for a different occupancy assumption. Admissions scale with occupancy,
 * and every avoidable bed day scales with admissions, so the stored 85% values scale linearly.
 * Beds freed divide by 365 x occupancy, so they do not change with it.
 */
export function atOccupancy(c: WasteCountry, occ: number, base: number) {
  const k = occ / base
  const avoidable = c.avoidable_bed_days * k
  return {
    totalBedDays: c.total_bed_days * k,
    readmissionBedDays: c.readmission_bed_days * k,
    excessStayBedDays: c.excess_stay_bed_days * k,
    avoidable,
    bedsFreed: avoidable / (365 * occ),
    patients: avoidable / c.peer_los,
  }
}

export const factorFor = (f: Factor, incomeGroup: string) => (incomeGroup !== 'High income' && f.value_lower_income != null ? f.value_lower_income : f.value)
