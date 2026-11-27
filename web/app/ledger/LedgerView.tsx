'use client'
import { useMemo, useState } from 'react'
import { TriangleChart, TriangleLegend } from '@/components/charts/TriangleChart'
import type { MapShape } from '@/components/charts/WorldMap'
import { WorldMap } from '@/components/charts/WorldMap'
import { ChartFrame } from '@/components/ui/ChartFrame'
import { Drawer } from '@/components/ui/Drawer'
import { Formula } from '@/components/ui/Formula'
import { Segmented } from '@/components/ui/Segmented'
import { StatusChip, statusLabel } from '@/components/ui/StatusChip'
import { Term } from '@/components/ui/Term'
import { num, share } from '@/lib/format'
import type { LedgerCountry, LedgerData, Status } from '@/lib/types'
import { Sparkline } from '@/components/charts/Sparkline'

type Metric = 'wait' | 'ed'
const META = {
  wait: { label: 'Elective waits', unit: 'weeks', areaUnit: 'week quarters', title: 'Who cleared the waiting list shock, and who is still carrying it?' },
  ed: { label: 'Emergency 4 hour %', unit: 'points', areaUnit: 'point quarters', title: 'Who got the emergency department back to its old level?' },
}
const ORDER: Status[] = ['recovered', 'recovering', 'stalled', 'worse']

// Map bins follow the status thresholds (10%, 50%, 100%), with Recovering split at 30% so the map shows spread.
const BINS = [
  { max: 0.1, fill: '#3A8F6B', label: '10% or less', status: 'Recovered' },
  { max: 0.3, fill: '#EED7B8', label: '10 to 30%', status: 'Recovering' },
  { max: 0.5, fill: '#C98321', label: '30 to 50%', status: 'Recovering' },
  { max: 1.0, fill: '#D9573B', label: '50 to 100%', status: 'Stalled' },
  { max: Infinity, fill: '#6D2C1E', label: 'Above 100%', status: 'Worse than peak' },
]
const binFill = (v: number) => BINS.find((b) => v <= b.max)!.fill

export function LedgerView({ ledger, shapes, mapW, mapH }: { ledger: LedgerData; shapes: MapShape[]; mapW: number; mapH: number }) {
  const [metric, setMetric] = useState<Metric>('wait')
  const [open, setOpen] = useState<string | null>(null)
  const rows = useMemo(() => [...ledger.countries].sort((a, b) => b[metric].unrecovered - a[metric].unrecovered), [ledger, metric])
  const fill = Object.fromEntries(ledger.countries.map((c) => [c.iso3, binFill(c[metric].unrecovered)]))
  const label = Object.fromEntries(ledger.countries.map((c) => [c.iso3, `${c.name}: ${statusLabel(c[metric].status)}, ${share(c[metric].unrecovered)} of the shock still present`]))
  const counts = ORDER.map((s) => ({ s, n: ledger.countries.filter((c) => c[metric].status === s).length }))
  const country = ledger.countries.find((c) => c.iso3 === open)

  return (
    <div className="space-y-8">
      <ChartFrame
        title={META[metric].title}
        subtitle={`${META[metric].label}, population weighted country series. Status from the share of the deepest gap still present in 2024.`}
        actions={<Segmented label="Metric" value={metric} onChange={setMetric} options={[{ value: 'wait', label: 'Elective waits' }, { value: 'ed', label: 'Emergency 4 hour' }]} />}
        note={
          <div className="space-y-4">
            <ul className="flex flex-wrap gap-2" aria-label="Countries by status">
              {counts.map(({ s, n }) => <li key={s} className="flex items-center gap-2"><StatusChip status={s} /><span className="font-mono text-small tnum text-slate-500">{n}</span></li>)}
            </ul>
            <Formula>
              <p>Baseline is each country&apos;s mean for 2018 Q1 to 2019 Q4. The gap each quarter is the value minus baseline for waits, and baseline minus value for the emergency department, so a positive gap is always worse.</p>
              <p><strong>Depth</strong> is the largest gap from 2020 Q2. <strong>Lost capacity area</strong> is the sum of positive gaps from 2020 Q2 to 2024 Q4. <strong>Still present</strong> is the mean 2024 gap divided by depth.</p>
              <p>Recovered: 10% or less still present. Recovering: up to 50%. Stalled: up to 100%. Worse than peak: above 100%.</p>
            </Formula>
          </div>
        }
      >
        <WorldMap shapes={shapes} fill={fill} label={label} onSelect={setOpen} selected={open} width={mapW} height={mapH} />
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-foot text-slate-500">
          <span className="font-semibold text-ink-500">Shock still present in 2024</span>
          {BINS.map((b) => (
            <span key={b.label} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px]" style={{ background: b.fill }} aria-hidden />{b.label} <span className="text-muted">({b.status})</span></span>
          ))}
        </div>
        <p className="mt-2 text-foot text-slate-500">Select a country on the map or in the table to open its ledger.</p>
      </ChartFrame>

      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="max-h-[640px] overflow-auto">
          <table className="w-full min-w-[640px] text-small">
            <caption className="sr-only">Countries ranked by share of the {META[metric].label.toLowerCase()} shock still present in 2024</caption>
            <thead className="sticky top-0 z-10 bg-ink-500 text-left text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Country</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold"><Term tech="Unrecovered share" explain="Mean 2024 gap divided by the deepest gap.">Still present</Term></th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Depth</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold"><Term tech="Resilience triangle area" explain="Sum of quarterly gaps from 2020 Q2 to 2024 Q4.">Lost capacity</Term></th>
                <th scope="col" className="px-4 py-3 font-semibold">2018 to 2024</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => {
                const t = c[metric]
                return (
                  <tr key={c.iso3} className={i % 2 ? 'bg-paper' : 'bg-surface'}>
                    <th scope="row" className="px-4 py-2 text-left font-medium">
                      <button type="button" onClick={() => setOpen(c.iso3)} className="link text-left no-underline hover:underline">{c.name}</button>
                    </th>
                    <td className="px-4 py-2"><StatusChip status={t.status} /></td>
                    <td className="px-4 py-2 text-right font-mono tnum">{share(t.unrecovered)}</td>
                    <td className="px-4 py-2 text-right font-mono tnum">{num(t.depth, 1)} {metric === 'wait' ? 'wk' : 'pt'}</td>
                    <td className="px-4 py-2 text-right font-mono tnum">{num(t.area, 0)}</td>
                    <td className="px-4 py-2"><Sparkline series={t.series} baseline={t.baseline} worseUp={metric === 'wait'} label={`${c.name} trend`} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer open={!!country} onClose={() => setOpen(null)} title={country?.name ?? ''}>
        {country ? <CountryLedger c={country} quarters={ledger.quarters} metric={metric} /> : null}
      </Drawer>
    </div>
  )
}

function CountryLedger({ c, quarters, metric }: { c: LedgerCountry; quarters: string[]; metric: Metric }) {
  return (
    <div className="space-y-8">
      {(['wait', 'ed'] as Metric[]).sort((a) => (a === metric ? -1 : 1)).map((m) => {
        const t = c[m]
        const u = m === 'wait' ? 'weeks' : 'points'
        return (
          <section key={m} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-h3">{META[m].label}</h3>
              <StatusChip status={t.status} />
            </div>
            <dl className="grid grid-cols-3 gap-3">
              {[
                ['Depth', `${num(t.depth, 1)}`, u],
                ['Lowest point', quarters[t.trough], ''],
                ['Still present', share(t.unrecovered), 'of depth'],
              ].map(([k, v, s]) => (
                <div key={k} className="rounded-control bg-surface p-3">
                  <dt className="eyebrow">{k}</dt>
                  <dd className="mt-1 font-mono text-h3 tnum">{v}</dd>
                  {s ? <dd className="text-foot text-slate-500">{s}</dd> : null}
                </div>
              ))}
            </dl>
            <div className="rounded-control bg-surface p-3">
              <TriangleChart t={t} quarters={quarters} metric={m} height={220} />
              <div className="mt-2"><TriangleLegend /></div>
            </div>
            <p className="text-small text-slate-700">
              Lost capacity area: <span className="font-mono tnum">{num(t.area, 1)}</span> {META[m].areaUnit}.{' '}
              {t.quarters_to_recover != null ? <>Back within 10% of depth {t.quarters_to_recover} quarters after the lowest point.</> : <>Not yet back within 10% of depth.</>}
            </p>
          </section>
        )
      })}
      <a href={`/brief/${c.iso3.toLowerCase()}/`} className="link text-small">Open the {c.name} board brief</a>
      <p className="text-foot italic text-muted">Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence.</p>
    </div>
  )
}
