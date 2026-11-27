import type { Coef } from '@/lib/types'
import { num } from '@/lib/format'

/** Point and 90% interval per term. Ink at 12% for the range, never dashed. Terms whose interval excludes zero are drawn in ink. */
export function CoefPlot({ coefs, unit }: { coefs: Coef[]; unit: string }) {
  const lo = Math.min(0, ...coefs.map((c) => c.lo)), hi = Math.max(0, ...coefs.map((c) => c.hi))
  const pad = (hi - lo) * 0.06
  const x = (v: number) => ((v - (lo - pad)) / (hi - lo + 2 * pad)) * 100
  return (
    <div>
      <ul className="space-y-3">
        {coefs.map((c) => {
          const clear = c.lo > 0 || c.hi < 0
          return (
            <li key={c.term} className="grid grid-cols-1 gap-1 sm:grid-cols-[200px_1fr_128px] sm:items-center sm:gap-4">
              <span className="text-small text-ink-500">{c.label}</span>
              <span className="relative block h-6" aria-hidden>
                <span className="absolute inset-y-0 w-px bg-slate-300" style={{ left: `${x(0)}%` }} />
                <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full" style={{ left: `${x(c.lo)}%`, width: `${x(c.hi) - x(c.lo)}%`, background: 'rgba(14,59,67,0.12)' }} />
                <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" style={{ left: `${x(c.coef)}%`, background: clear ? '#0E3B43' : '#FFFFFF', borderColor: clear ? '#0E3B43' : '#AAB0B5' }} />
              </span>
              <span className="whitespace-nowrap font-mono text-small tnum text-slate-700 sm:text-right">{num(c.coef, 3)} <span className="text-muted">p {num(c.p, 2)}</span></span>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-foot text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-ink-500" />Likely range clears zero</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-slate-300 bg-white" />Range crosses zero</span>
        <span>Change in {unit} for one unit more of each factor, 90% range</span>
      </p>
    </div>
  )
}
