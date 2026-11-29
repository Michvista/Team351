import Link from 'next/link'
import { Replay } from '@/components/charts/Replay'
import { LoopDiagram } from '@/components/charts/LoopDiagram'
import { ButtonLink } from '@/components/ui/Button'
import { Gloss } from '@/components/ui/Gloss'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { getData } from '@/lib/data'
import { corr, num, share } from '@/lib/format'
import { loopLabels } from '@/lib/loopLabels'
import { ConsumptionLedger } from '@/components/ConsumptionLedger'
import { REPORT_URL } from '@/components/layout/nav'
import { DownloadIcon } from '@/components/icons'

export default function FrontDoor() {
  const s = getData('summary')
  const loop = getData('loop')
  const brief = getData('brief_answers')
  const h = s.headline
  const worse = h.worse_after_2021
  const worseName = worse.length === 1 ? s.countries.find((c) => c.iso3 === worse[0])?.name : `${worse.length} systems`
  const lag = loop.lead_lag.find((x) => x.key === 'queue_to_burnout')!
  const rc = Object.fromEntries(loop.recovery.correlations.map((c) => [c.key, c.r]))
  const waste = getData('waste')
  const ukUse = waste.consumption.find((c) => c.iso3 === 'GBR')!
  const rb = getData('robustness')
  const fe = rb.uk_check.fe_vacancy
  const noUk = rb.uk_check.region_without_gbr.drivers
  const icu = h.icu

  const steps = [
    { n: 1, head: 'ICU recovered, emergency care did not', text: `Intensive care occupancy is back to ${num(icu['Post-Pandemic'], 1)}% against ${num(icu['Pre-Pandemic'], 1)}% before the pandemic. Emergency departments bottomed out in ${h.ed_low.quarter}, and ${h.regions_ed_recovered === 0 ? 'no region is' : `${share(h.regions_ed_recovered)} of regions are`} back to its 2019 level.`,
      links: [['/ledger/', 'Shock Ledger']] },
    { n: 2, head: 'Inside each region, staff gaps go with longer waits', text: `Each extra vacancy point goes with about ${num(fe.coef, 2)} weeks longer waits, whichever country is left out. Across countries the link rests mainly on the UK.`,
      links: [['/loop/', 'The Loop'], ['/robustness/', 'Is the finding real?']] },
    { n: 3, head: 'Retain before you buy, and what it saves', text: `Refilling posts costs no new material. The UK’s avoidable stays alone cost ${ukUse.cost.nhs ? `£${num(ukUse.cost.nhs.low / 1e9, 1)}bn to £${num(ukUse.cost.nhs.high / 1e9, 1)}bn` : ''} a year.`,
      links: [['/simulate/', 'Retain vs Buy'], ['#consumption', 'Consumption ledger']] },
  ]

  const findings = [
    { n: `${num(h.ed_low.value, 1)}%`, href: '/ledger/', head: `Emergency departments were at their worst in ${h.ed_low.quarter}, a year after the acute phase ended.`,
      how: `Share of ED patients seen within 4 hours, mean of 212 regions. It was ${num(h.ed_low.mean_2019, 1)}% in 2019, and ${share(h.regions_ed_recovered)} of regions are back within a point of that.` },
    { n: share(h.regions_wait_recovered, 1), href: '/ledger/', head: 'of the 212 regions have their elective waits back within 5% of 2019.',
      how: `Mean wait went from ${num(h.wait_by_year['2019'], 1)} weeks in 2019 to ${num(h.wait_by_year['2021'], 1)} in 2021, and stood at ${num(h.wait_by_year['2024'], 1)} in 2024.` },
    { n: `r = ${corr(lag.r)}`, href: '/loop/', head: 'A longer queue this year went with more staff burnout the next.',
      how: `Year on year changes in each region, ${lag.n.toLocaleString('en-GB')} pairs. The reverse order is weaker (r = ${corr(loop.lead_lag.find((x) => x.key === 'burnout_to_queue')!.r)}).` },
    { n: `${num(fe.coef, 2)} weeks`, href: '/loop/', head: 'Inside each region, each extra vacancy point goes with longer waits.',
      how: `Fixed effects model, each region against itself over time: ${num(fe.loo_min, 2)} to ${num(fe.loo_max, 2)} weeks whichever of the 32 countries is left out. Across countries the staff link (r = ${corr(rc.vacancy_rise)}) rests mainly on the UK; without it, higher spending is the clearest link (r = ${corr(noUk.spend_level.r)} across 200 regions). Beds show no benefit (r = ${corr(rc.beds_change)}).` },
    { n: `${worse.length} of 32`, href: worse.length === 1 ? `/brief/${worse[0].toLowerCase()}/` : '/ledger/', head: worse.length === 1 ? `${worseName} is the only system whose waits rose after 2021.` : 'systems saw waits rise after 2021.',
      how: `${num(h.uk_wait['2021'], 1)} weeks in 2021, ${num(h.uk_wait['2024'], 1)} in 2024, while its burnout and vacancy rates stayed above its peers.` },
  ]

  const pages = [
    ['/ledger/', 'Shock Ledger', 'How deep each system fell, when it turned, and how much of the shock is left.'],
    ['/loop/', 'The Loop', 'How waits, burnout and vacancies moved together inside each region.'],
    ['/robustness/', 'Is the finding real?', 'Six checks on the staff finding: shuffles, intervals, direction, one country out, placebo, and the UK on its own.'],
    ['/simulate/', 'Retain vs Buy', 'Refill posts or add beds for any of the 32 systems, with the footprint of each.'],
    ['/load/', 'Load Index', 'Accumulated strain against each region’s own past, and a 2025 watch list.'],
    ['/frontier/', 'Efficiency Frontier', 'Care delivered for the money, staff and beds put in.'],
    ['/waste/', 'Hidden Waste', 'Bed days lost to readmissions and long stays, what they cost in money, and their footprint.'],
    ['/brief/gbr/', 'Board briefs', 'One printable page for each country. Find any country from the search box.'],
  ]

  return (
    <>
      <nav aria-labelledby="start-here" className="mt-6 border-y border-ink-500 md:mt-8">
        <h2 id="start-here" className="sr-only">Start here</h2>
        <ol className="grid md:grid-cols-3">
          {steps.map((st) => (
            <li key={st.n} className="flex gap-3 border-b border-line py-3 last:border-b-0 md:border-b-0 md:border-l md:px-5 md:first:border-l-0 md:first:pl-0">
              <span className="font-mono text-[22px] leading-none text-coral-500">{st.n}</span>
              <div>
                <p className="text-small font-semibold text-ink-500">{st.head}</p>
                <p className="mt-0.5 hidden text-foot text-slate-500 lg:block">{st.text}</p>
                <p className="mt-1 flex flex-wrap gap-x-3 text-foot">
                  {st.links.map(([href, label]) => <Link key={href} href={href} className="link font-medium">{label}</Link>)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </nav>

      <section className="grid gap-x-12 gap-y-6 pb-8 pt-8 md:pt-10 lg:grid-cols-[1fr_340px] lg:items-end">
        <div>
          <p className="text-small font-medium text-teal-500">32 health systems, <Gloss k="region">212 regions</Gloss>, 2018 to 2024</p>
          <h1 className="mt-3 max-w-3xl font-display text-[34px] font-medium leading-[1.12] text-ink-500 md:text-[46px]" style={{ textWrap: 'balance' }}>
            Extra beds did not bring systems back.
          </h1>
          <p className="mt-4 max-w-2xl text-body text-slate-700">Beds show no benefit for recovery in any test. <Link href="/loop/" className="link">Inside each region</Link>, each extra vacancy point goes with about {num(fe.coef, 2)} weeks longer waits ({num(fe.loo_min, 2)} to {num(fe.loo_max, 2)}, whichever country is left out). <Link href="/robustness/" className="link">Across countries</Link> the staff link rests mainly on the UK, the only system still getting worse; without it, higher spending is the clearest link.</p>
        </div>
        <div className="text-body text-slate-700">
          <p>For a regional health authority board deciding where money, staff and beds go next. Our recommendation: retain before you buy. Refill vacant posts first, recover avoidable bed days second, and buy new beds last.</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink href="/ledger/">See who recovered</ButtonLink>
            <a href={REPORT_URL} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-control border border-ink-500 px-4 text-small font-medium text-ink-500 hover:bg-ink-500 hover:text-paper"><DownloadIcon size={16} />Full report (PDF)</a>
            <Link href="/simulate/" className="link text-small font-medium">Compare staff with beds</Link>
          </div>
        </div>
      </section>

      <div id="consumption" className="scroll-mt-24"><ConsumptionLedger row={ukUse} w={waste} /></div>

      <div className="mt-16"><Replay rows={brief.shock.replay} /></div>

      <section className="mt-16" aria-labelledby="findings">
        <h2 id="findings" className="font-display text-h2 text-ink-500">What the data shows</h2>
        <ol className="mt-6 border-t border-ink-500">
          {findings.map((f) => (
            <li key={f.head} className="grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[180px_1fr]">
              <p className="font-mono text-[26px] leading-tight tnum text-ink-500">{f.n.startsWith('r = ') && findings.findIndex((x) => x.n.startsWith('r = ')) === findings.indexOf(f) ? <><Gloss k="r">r</Gloss>{f.n.slice(1)}</> : f.n}</p>
              <div>
                <p className="text-body font-medium text-ink-500"><Link href={f.href} className="hover:underline">{f.head}</Link></p>
                <p className="mt-1 text-small text-slate-500">{f.how}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-foot italic text-muted">{SYNTHETIC_NOTICE} Correlations are associations, not proof of cause.</p>
      </section>

      <section className="mt-16 grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <div>
          <h2 className="font-display text-h2 text-ink-500">Why most systems stalled</h2>
          <div className="mt-4 space-y-3 text-body text-slate-700">
            <p>Waiting lists grew during the pandemic. In the year after a region&apos;s queue grew, its staff burnout tended to rise, and vacancies rose in step with burnout.</p>
            <p>Fewer staff meant fewer patients seen, so the queue stayed long. We call this the Loop. Germany, Denmark, Finland and Norway cleared 97% or more of their backlog, and all four kept vacancies within a third of a point of their 2019 level.</p>
          </div>
          <Link href="/loop/" className="link mt-4 inline-block text-small font-medium">See the evidence for each link</Link>
        </div>
        <Link href="/loop/" aria-label="Open The Loop" className="block">
          <LoopDiagram labels={loopLabels(loop)} compact />
        </Link>
      </section>

      <section className="mt-16" aria-labelledby="contents">
        <h2 id="contents" className="font-display text-h2 text-ink-500">In this app</h2>
        <table className="mt-6 w-full border-t border-ink-500 text-small">
          <tbody>
            {pages.map(([href, name, what]) => (
              <tr key={href} className="border-b border-line">
                <th scope="row" className="w-44 py-3 pr-6 text-left align-top font-medium"><Link href={href} className="link">{name}</Link>{href === '/simulate/' ? <Gloss k="retain">{null}</Gloss> : null}</th>
                <td className="py-3 text-slate-700">{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
