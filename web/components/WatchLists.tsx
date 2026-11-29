import Link from 'next/link'
import { Gloss } from '@/components/ui/Gloss'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { num } from '@/lib/format'
import type { EarlyWarningData, WatchEntry } from '@/lib/types'

function List({ title, sub, rows, unit, total, limit }: { title: string; sub: string; rows: WatchEntry[]; unit: 'weeks' | 'points'; total: number; limit?: number }) {
  const shown = limit ? rows.slice(0, limit) : rows
  return (
    <section className="min-w-0 border-t-2 border-ink-500 pt-4">
      <h3 className="text-h3 text-ink-500">{title}</h3>
      <p className="mt-1 text-small text-slate-500">{sub} {rows.length} of {total} regions.</p>
      <ol className="mt-4 border-t border-line">
        {shown.map((r, i) => (
          <li key={r.id} className="grid grid-cols-[28px_1fr_auto] gap-x-3 border-b border-line py-3">
            <span className="font-mono text-small tnum text-slate-500">{i + 1}</span>
            <div className="min-w-0">
              <Link href={`/brief/${r.iso3.toLowerCase()}/`} className="text-small font-medium text-ink-500 hover:underline">{r.name}</Link>
              <p className="mt-0.5 text-small text-slate-700">{r.sentence}</p>
            </div>
            <div className="text-right">
              <p className={`whitespace-nowrap font-mono text-small tnum ${unit === 'weeks' ? 'text-coral-700' : 'text-coral-700'}`}>
                {r.change > 0 ? '+' : '−'}{num(Math.abs(r.change), 2)} {unit === 'weeks' ? 'wk' : 'pts'}
              </p>
              <p className="whitespace-nowrap font-mono text-foot tnum text-slate-500">{num(r.now, 1)} to {num(r.next, 1)}{unit === 'points' ? '%' : ''}</p>
            </div>
          </li>
        ))}
      </ol>
      {limit && rows.length > limit ? <p className="mt-3 text-small"><Link href="/forecast/" className="link">See all {rows.length}</Link></p> : null}
    </section>
  )
}

/** Two honest lists: only regions forecast to get worse on that measure, each ranked by its own change. */
export function WatchLists({ ew, limit, total = 212 }: { ew: EarlyWarningData; limit?: number; total?: number }) {
  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-2">
        <List title={`Waits forecast to rise in ${ew.watch.year}`} sub="Ranked by the forecast rise in elective wait." rows={ew.watch.wait_rise} unit="weeks" total={total} limit={limit} />
        <List title={`ED forecast to fall in ${ew.watch.year}`} sub="Ranked by the forecast fall in the share of ED patients seen within four hours." rows={ew.watch.ed_fall} unit="points" total={total} limit={limit} />
      </div>
      <p className="mt-4 text-small text-slate-700">Each sentence comes from that region&apos;s strongest <Gloss k="shap">SHAP</Gloss> driver: the input that pushed its forecast furthest towards trouble.</p>
      <p className="mt-2 text-foot italic text-muted">{SYNTHETIC_NOTICE} Forecasts are a watch list, not a promise.</p>
    </div>
  )
}
