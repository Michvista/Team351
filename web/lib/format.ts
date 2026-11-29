// Number rules from the build doc, section 9.4.
const MINUS = '−'

/** Thousands with commas, fixed decimals, true minus sign for charts and tables. */
export function num(v: number, dp = 0): string {
  const s = Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp })
  return v < 0 && Number(s.replace(/,/g, '')) !== 0 ? `${MINUS}${s}` : s
}
export const pct = (v: number, dp = 1) => `${num(v, dp)}%`
export const share = (v: number, dp = 0) => `${num(v * 100, dp)}%`
export const corr = (v: number) => num(v, 2)
export const signed = (v: number, dp = 1) => (v > 0 ? `+${num(v, dp)}` : num(v, dp))

/** Negative values in prose are written as words. */
export function prose(v: number, dp = 2): string {
  return v < 0 ? `minus ${num(-v, dp)}` : num(v, dp)
}

/** Big counts in words: 10.2 million, 3,400. */
export function big(v: number): string {
  const a = Math.abs(v)
  if (a >= 1e9) return `${num(v / 1e9, 1)} billion`
  if (a >= 1e6) return `${num(v / 1e6, 1)} million`
  if (a >= 1e4) return `${num(v / 1e3, 0)} thousand`
  return num(v, 0)
}

/** Money in words: GBP 3.5bn, USD 412m. Rounded to one decimal place for billions and whole millions below. */
export function money(v: number, currency: 'GBP' | 'USD'): string {
  const sym = currency === 'GBP' ? '£' : 'US$'
  if (v >= 1e9) return `${sym}${num(v / 1e9, 1)}bn`
  if (v >= 1e6) return `${sym}${num(v / 1e6, 0)}m`
  return `${sym}${num(v / 1e3, 0)}k`
}
export const moneyRange = (r: { low: number; high: number; currency: 'GBP' | 'USD' }) => `${money(r.low, r.currency)} to ${money(r.high, r.currency)}`
