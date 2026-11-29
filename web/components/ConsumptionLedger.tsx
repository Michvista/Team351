import Link from 'next/link'
import { Gloss } from '@/components/ui/Gloss'
import { cn } from '@/lib/cn'
import { big, money, moneyRange, num } from '@/lib/format'
import type { ConsumptionRow, WasteData } from '@/lib/types'

export const LEDGER_SENTENCE = 'Every avoidable bed day consumes staff time, energy, linen and supplies and produces waste. Keeping staff shortens stays, so the same system serves more patients while consuming less.'

/** The cost line for one country: the NHS range for the UK, the WHO-CHOICE lower bound elsewhere. */
export function costText(row: ConsumptionRow): { value: string; label: string } {
  if (row.cost.nhs) return { value: moneyRange(row.cost.nhs), label: `at £${row.cost.nhs.per_day_low} to £${row.cost.nhs.per_day_high} per bed day (NHS figures)` }
  const w = row.cost.who
  if (!w) return { value: 'Not available', label: 'cost per bed day not published by WHO-CHOICE' }
  return { value: `at least ${money(w.low, 'USD')} to ${money(w.high, 'USD')}`, label: `2010 US dollars, WHO-CHOICE, a lower bound` }
}

/**
 * The SDG 12 consumption ledger: what one year of avoidable bed days uses up. Every figure is the
 * pipeline's own, multiplied by a cited factor; the cost is a range, never a point.
 */
export function ConsumptionLedger({ row, w, compact = false, className }: { row: ConsumptionRow; w: WasteData; compact?: boolean; className?: string }) {
  const cost = costText(row)
  const cells = [
    { k: 'Avoidable bed days', v: big(row.avoidable_bed_days), sub: `${row.year}, 85% occupancy`, gloss: 'avoidable' as const },
    { k: 'Beds’ worth', v: num(row.beds_worth), sub: 'beds held for a full year' },
    { k: 'Hazardous waste', v: `${num(row.hazardous_waste_t)} t`, sub: `up to ${row.hazardous_waste_t / row.avoidable_bed_days * 1000 >= 0.45 ? '0.5' : '0.2'} kg per bed day` },
    { k: 'Carbon', v: `${num(row.co2e_t)} t`, sub: `CO2e; ${num(row.co2e_t_high)} t at the high factor` },
    { k: 'Cost', v: cost.value, sub: cost.label },
  ]
  return (
    <section aria-label={`${row.name} consumption ledger`} className={cn('border border-line bg-surface', compact ? 'p-4 print:p-0 print:border-0' : 'p-5 md:p-6', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={cn('font-display text-ink-500', compact ? 'text-h3' : 'text-h2')}>
          {compact ? 'What avoidable stays consume' : `What ${row.name === 'United Kingdom' ? 'the UK’s' : `${row.name}’s`} avoidable stays consume`}
        </h2>
        <p className="text-foot font-medium text-teal-500"><Gloss k="sdg12">SDG 12</Gloss> consumption ledger</p>
      </div>
      <dl className={cn('mt-3 grid gap-x-5 gap-y-3', compact ? 'grid-cols-2 sm:grid-cols-5 print:grid-cols-5' : 'grid-cols-2 md:grid-cols-5')}>
        {cells.map((c) => (
          <div key={c.k} className="border-t border-ink-500 pt-2">
            <dt className="text-foot text-slate-500">{c.gloss ? <Gloss k={c.gloss}>{c.k}</Gloss> : c.k}</dt>
            <dd className={cn('mt-1 font-mono tnum leading-tight text-ink-500', compact ? 'text-small font-medium' : 'text-[20px]')}>{c.v}</dd>
            <dd className="mt-0.5 text-foot leading-snug text-slate-500">{c.sub}</dd>
          </div>
        ))}
      </dl>
      <p className={cn('mt-3 text-slate-700', compact ? 'text-foot' : 'text-small')}>{LEDGER_SENTENCE}</p>
      {compact ? null : (
        <p className="mt-2 text-foot text-slate-500">
          Factors: hazardous waste {w.factors.find((f) => f.key === 'waste_kg')!.sources[0].name} ({w.factors.find((f) => f.key === 'waste_kg')!.sources[0].year}); carbon 37.9 to 45 kg CO2e per bed day (BMJ Innovations 2024; Prasad et al. 2022). Cost sources and every country on <Link href="/waste/#cost" className="link">Hidden Waste</Link>.
        </p>
      )}
    </section>
  )
}
