import { num } from '@/lib/format'

/**
 * Horizontal diverging bars for correlations and similar values from minus 1 to 1.
 * Plain HTML so labels wrap on phones and screen readers read a list.
 */
export function CorrBars({ rows, highlight }: { rows: { label: string; r: number; note?: string }[]; highlight?: (r: { label: string; r: number }) => boolean }) {
  return (
    <ul className="space-y-4">
      {rows.map((row) => {
        const on = highlight ? highlight(row) : true
        const w = Math.abs(row.r) * 50
        return (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-4 text-small">
              <span className="text-ink-500">{row.label}</span>
              <span className="font-mono tnum text-ink-500">r = {num(row.r, 2)}</span>
            </div>
            <div className="relative mt-2 h-3 rounded-full bg-sunken" aria-hidden>
              <span className="absolute inset-y-[-3px] left-1/2 w-px bg-slate-300" />
              <span className="absolute inset-y-0 rounded-full" style={{ left: row.r >= 0 ? '50%' : `${50 - w}%`, width: `${w}%`, background: on ? '#D9573B' : '#CBCED1' }} />
            </div>
            {row.note ? <p className="mt-1 text-foot text-slate-500">{row.note}</p> : null}
          </li>
        )
      })}
      <li className="flex justify-between font-mono text-foot text-slate-500" aria-hidden><span>&minus;1</span><span>0</span><span>1</span></li>
    </ul>
  )
}
