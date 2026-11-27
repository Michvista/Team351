import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BriefIcon, PulseIcon } from '@/components/icons'
import { Badge } from '@/components/icons'
import { StatusChip, TierChip } from '@/components/ui/StatusChip'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { Sparkline } from '@/components/charts/Sparkline'
import { getData } from '@/lib/data'
import { big, num, share } from '@/lib/format'
import { PrintButton } from './PrintButton'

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
  const arch = getData('archetypes').groups.find((g) => g.members.includes(iso))!
  const rec = getData('loop').recovery.points.find((p) => p.iso3 === iso)!
  const sim = getData('simulator')
  const sc = sim.countries.find((c) => c.iso3 === iso)!
  const quarters = getData('ledger').quarters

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
    { title: arch.name, text: arch.prescription, measure: fr.score < 0.999 ? `Efficiency score ${num(fr.score, 2)}: same results possible with ${share(1 - fr.score)} fewer inputs.` : 'On the efficiency frontier: hold inputs steady while waits recover.' },
  ]

  return (
    <article className="mx-auto max-w-[820px] py-10 print:max-w-none print:py-0">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow flex items-center gap-2"><BriefIcon size={16} className="text-teal-500" />Board brief</p>
        <PrintButton />
      </div>
      <div className="rounded-card border border-line bg-surface p-8 shadow-card print:border-0 print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b border-line pb-5">
          <div>
            <p className="eyebrow">Allostat board brief &middot; 2024</p>
            <h1 className="mt-2 font-display text-h1 text-ink-500">{s.name}</h1>
            <p className="mt-1 text-small text-slate-500">{s.income_group} &middot; {getData('summary').countries.length} systems compared</p>
          </div>
          <Badge size={40}><PulseIcon size={24} /></Badge>
        </header>

        <dl className="grid grid-cols-2 gap-4 border-b border-line py-5 sm:grid-cols-4 print:grid-cols-4">
          <div><dt className="eyebrow">Waiting list</dt><dd className="mt-2"><StatusChip status={s.wait_status} /></dd></div>
          <div><dt className="eyebrow">Emergency 4 hour</dt><dd className="mt-2"><StatusChip status={s.ed_status} /></dd></div>
          <div><dt className="eyebrow">Accumulated strain</dt><dd className="mt-2 flex items-center gap-2"><TierChip tier={ld.tier} /><span className="font-mono text-foot text-slate-500">#{rank}</span></dd></div>
          <div><dt className="eyebrow">Archetype</dt><dd className="mt-2 text-small font-semibold text-ink-500">{arch.name}</dd></div>
        </dl>

        <section className="grid gap-6 border-b border-line py-5 sm:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto]">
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

        <section className="py-5">
          <h2 className="font-display text-h2">Three actions</h2>
          <ol className="mt-3 space-y-4">
            {actions.map((a, i) => (
              <li key={a.title} className="grid gap-1 border-l-4 border-teal-500 bg-teal-50 px-4 py-3 text-small print:break-inside-avoid">
                <p className="font-semibold text-teal-700">{i + 1}. {a.title}</p>
                <p className="text-ink-500">{a.text}</p>
                <p className="text-foot text-slate-500">Measure: {a.measure}</p>
              </li>
            ))}
          </ol>
        </section>
        <footer className="border-t border-line pt-3 text-foot italic text-muted">
          {SYNTHETIC_NOTICE} Associations, not proof of cause. Method and formulas: allostat method page.
        </footer>
      </div>
    </article>
  )
}
