import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PulseIcon } from '@/components/icons'
import { Gloss } from '@/components/ui/Gloss'
import { StatusChip, TierChip } from '@/components/ui/StatusChip'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { Sparkline } from '@/components/charts/Sparkline'
import { getData } from '@/lib/data'
import { big, num, share } from '@/lib/format'
import { PrintButton } from './PrintButton'
import { ConsumptionLedger } from '@/components/ConsumptionLedger'

export const dynamicParams = false
export function generateStaticParams() {
  return getData('summary').countries.map((c) => ({ iso3: c.iso3.toLowerCase() }))
}

export function generateMetadata({ params }: { params: { iso3: string } }): Metadata {
  const c = getData('summary').countries.find((x) => x.iso3.toLowerCase() === params.iso3)
  return { title: c ? `${c.name} board brief` : 'Board brief', description: c ? `One page board brief for ${c.name}: status, strain, archetype, findings and actions.` : undefined }
}

export default function BriefPage({ params }: { params: { iso3: string } }) {
  const iso = params.iso3.toUpperCase()
  const s = getData('summary').countries.find((c) => c.iso3 === iso)
  if (!s) notFound()
  const led = getData('ledger').countries.find((c) => c.iso3 === iso)!
  const load = getData('load')
  const ld = load.countries.find((c) => c.iso3 === iso)!
  const rank = load.countries.findIndex((c) => c.iso3 === iso) + 1
  const fr = getData('frontier').countries.find((c) => c.iso3 === iso)!
  const waste = getData('waste')
  const ws = waste.countries.find((c) => c.iso3 === iso)!
  const use = waste.consumption.find((c) => c.iso3 === iso)!
  const arch = getData('archetypes').groups.find((g) => g.members.includes(iso))!
  const rec = getData('loop').recovery.points.find((p) => p.iso3 === iso)!
  const sim = getData('simulator')
  const sc = sim.countries.find((c) => c.iso3 === iso)!
  const quarters = getData('ledger').quarters
  // 2025 forecast: regions of this country on either watch list, and the worst one by its place in its list.
  const ew = getData('early_warning')
  const nRegions = ew.regions.filter((r) => r.iso3 === iso).length
  const onWait = ew.watch.wait_rise.map((e, i) => ({ e, pos: i / ew.watch.wait_rise.length, kind: 'wait' as const })).filter((x) => x.e.iso3 === iso)
  const onEd = ew.watch.ed_fall.map((e, i) => ({ e, pos: i / ew.watch.ed_fall.length, kind: 'ed' as const })).filter((x) => x.e.iso3 === iso)
  const watched = new Set([...onWait, ...onEd].map((x) => x.e.id))
  const worst = [...onWait, ...onEd].sort((a, b) => a.pos - b.pos)[0]

  const vacRise = Number(rec.vacancy_rise)
  const burnRise = Number(rec.burnout_rise)
  const vCoef = sim.coefficients.wait.vacancy_rate_pct.coef
  const wait24 = led.wait.series.slice(-4).reduce((a, b) => a + b, 0) / 4
  const ed24 = led.ed.series.slice(-4).reduce((a, b) => a + b, 0) / 4
  const bedsFreed = ws.avoidable_bed_days / (365 * waste.occupancy_default)

  const findings = [
    { title: 'Waiting list', text: `Elective waits averaged ${num(wait24, 1)} weeks in 2024 against ${num(led.wait.baseline, 1)} before the pandemic. ${share(Math.max(0, led.wait.unrecovered))} of the deepest gap (${num(led.wait.depth, 1)} weeks, ${quarters[led.wait.trough]}) is still present.` },
    { title: 'Emergency department', text: `${num(ed24, 1)}% of patients were seen within 4 hours in 2024, against ${num(led.ed.baseline, 1)}% before the pandemic. The lowest point was ${quarters[led.ed.trough]}, ${num(led.ed.depth, 1)} points down.` },
    { title: 'Workforce', text: `Since 2019 the vacancy rate has ${vacRise >= 0 ? 'risen' : 'fallen'} by ${num(Math.abs(vacRise), 1)} points and burnout has ${burnRise >= 0 ? 'risen' : 'fallen'} by ${num(Math.abs(burnRise), 1)} points. Vacancy is ${num(sc.vacancy, 1)}% today.` },
  ]
  const actions = [
    vacRise > 0.5
      ? { title: 'Refill the posts lost since 2019', text: `Bring the vacancy rate back down by ${num(vacRise, 1)} points. In this data that is associated with ${num(Math.abs(vCoef * vacRise), 2)} fewer weeks of wait, with no new material footprint.`, measure: 'Vacancy rate and burnout index, each survey year.' }
      : { title: 'Protect the staff you have', text: `Vacancies are ${vacRise < 0 ? 'below' : 'close to'} their 2019 level. Keep them there: in this data each point of vacancy goes with ${num(vCoef, 3)} more weeks of wait.`, measure: 'Vacancy rate and burnout index, each survey year.' },
    { title: 'Recover avoidable bed days', text: `Matching the best quarter of ${s.income_group.toLowerCase()} peers on readmissions and length of stay frees ${big(ws.avoidable_bed_days)} bed days a year, about ${big(bedsFreed)} beds' worth.`, measure: '30 day readmission % and average length of stay, quarterly.' },
    { title: arch.name, text: arch.prescription, measure: `Efficiency score ${num(fr.score, 2)} against all 32 systems, ${num(fr.score_within, 2)} against income peers.` },
  ]

  return (
    <article className="mx-auto max-w-[820px] py-10 print:max-w-none print:py-0 print:[zoom:0.86]">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-small font-medium text-teal-500">Board brief</p>
        <PrintButton />
      </div>
      <div className="border border-line bg-surface p-6 sm:p-10 print:border-0 print:p-0">
        <header className="border-b-2 border-ink-500 pb-5 print:pb-3">
          <div>
            <p className="flex items-center gap-1.5 text-small text-slate-500"><PulseIcon size={16} className="text-coral-500" />Allostat board brief, 2024</p>
            <h1 className="mt-2 font-display text-h1 text-ink-500">{s.name}</h1>
            <p className="mt-1 text-small text-slate-500">{s.income_group} &middot; {getData('summary').countries.length} systems compared</p>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-4 border-b border-line py-5 print:py-3 sm:grid-cols-4 print:grid-cols-4">
          <div><dt className="text-foot text-slate-500">Waiting list</dt><dd className="mt-2"><StatusChip status={s.wait_status} /></dd></div>
          <div><dt className="text-foot text-slate-500">Emergency 4 hour</dt><dd className="mt-2"><StatusChip status={s.ed_status} /></dd></div>
          <div><dt className="text-foot text-slate-500">Accumulated strain</dt><dd className="mt-2 flex items-center gap-2"><TierChip tier={ld.tier} /><span className="font-mono text-foot text-slate-500">#{rank}</span></dd></div>
          <div><dt className="text-foot text-slate-500"><Gloss k="archetypes">Archetype</Gloss></dt><dd className="mt-2 text-small font-semibold text-ink-500">{arch.name}</dd></div>
        </dl>

        <section className="grid gap-6 border-b border-line py-5 print:py-3 sm:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-h2">Three findings</h2>
            <ol className="mt-3 space-y-3">
              {findings.map((f, i) => (
                <li key={f.title} className="flex gap-3 text-small"><span className="font-mono text-slate-500">{i + 1}</span><span><strong className="font-semibold text-ink-500">{f.title}.</strong> <span className="text-slate-700">{f.text}</span></span></li>
              ))}
            </ol>
          </div>
          <div className="space-y-3 text-foot text-slate-500">
            <div><p>Elective wait, 2018 to 2024</p><Sparkline series={led.wait.series} baseline={led.wait.baseline} worseUp width={160} height={36} label={`${s.name} elective wait trend`} /></div>
            <div><p>ED within 4 hours, 2018 to 2024</p><Sparkline series={led.ed.series} baseline={led.ed.baseline} worseUp={false} width={160} height={36} label={`${s.name} ED trend`} /></div>
          </div>
        </section>

        <section className="py-5 print:py-3">
          <h2 className="font-display text-h2">Three actions</h2>
          <ol className="mt-3 border-t border-line">
            {actions.map((a, i) => (
              <li key={a.title} className="grid gap-1 border-b border-line py-3 text-small print:break-inside-avoid print:py-2">
                <p className="font-semibold text-ink-500">{i + 1}. {a.title}</p>
                <p className="text-ink-500">{a.text}</p>
                <p className="text-foot text-slate-500">Measure: {a.measure}</p>
              </li>
            ))}
          </ol>
        </section>
        <ConsumptionLedger row={use} w={waste} compact className="print:break-inside-avoid print:py-2" />

        <section className="border-t border-line py-4 text-small print:break-inside-avoid print:py-2">
          <h2 className="font-display text-h2">2025 forecast</h2>
          {worst ? (
            <p className="mt-2 text-slate-700">
              {watched.size} of its {nRegions} regions {watched.size === 1 ? 'is' : 'are'} forecast to get worse on waits or ED in 2025. The most at risk is {worst.e.name}: {worst.kind === 'wait'
                ? <>its wait is forecast to rise by {num(worst.e.change, 2)} weeks, from {num(worst.e.now, 1)} to {num(worst.e.next, 1)}.</>
                : <>its ED performance is forecast to fall by {num(-worst.e.change, 2)} points, from {num(worst.e.now, 1)}% to {num(worst.e.next, 1)}%.</>} {worst.e.sentence}
            </p>
          ) : <p className="mt-2 text-slate-700">None of its {nRegions} regions is forecast to get worse on waits or ED in 2025.</p>}
        </section>

        <footer className="border-t border-line pt-3 text-foot italic text-muted">
          {SYNTHETIC_NOTICE} Associations, not proof of cause. Formulas are on the Allostat method page.
        </footer>
      </div>
    </article>
  )
}
