import Link from 'next/link'
import type { Metadata } from 'next'
import { Gloss } from '@/components/ui/Gloss'
import { NextStep, PageHeader, Section } from '@/components/layout/PageHeader'
import { CorrBars } from '@/components/charts/Bars'
import { CoefPlot } from '@/components/charts/CoefPlot'
import { ChartFrame } from '@/components/ui/ChartFrame'
import { Callout } from '@/components/ui/Callout'
import { Formula } from '@/components/ui/Formula'
import { Term } from '@/components/ui/Term'
import { getData } from '@/lib/data'
import { corr, num } from '@/lib/format'
import { INCOME_COLOR } from '@/components/charts/theme'
import { loopLabels } from '@/lib/loopLabels'
import { LoopExplorer } from './LoopClient'
import { RegionScatter } from '@/components/charts/RegionScatter'

export const metadata: Metadata = { title: 'The Loop', description: 'Queue, burnout, vacancy, capacity: the mechanism that kept systems from recovering.' }

export default function LoopPage() {
  const loop = getData('loop')
  const ll = Object.fromEntries(loop.lead_lag.map((x) => [x.key, x]))
  const rc = loop.recovery.correlations
  const sample = loop.scatter
  const rec = loop.recruitment
  const uk = getData('robustness').uk_check
  const fe = uk.fe_vacancy
  const income = Object.fromEntries(getData('summary').countries.map((c) => [c.iso3, c.income_group]))

  return (
    <>
      <PageHeader
        eyebrow="The Loop"
        finding="Inside each region, staff gaps go with longer waits."
        lede={<>Beds show no benefit for recovery in any test. <Gloss k="within">Inside each region</Gloss>, each extra vacancy point goes with about {num(fe.coef, 2)} weeks longer waits ({num(fe.loo_min, 2)} to {num(fe.loo_max, 2)}, whichever country is left out). Across countries the staff link rests mainly on the UK, the only system still getting worse; without it, higher spending is the clearest link. Within regions, burnout also rose and fell with the waiting list (<Gloss k="r">r</Gloss> = {corr(loop.within_region.burnout_wait)}). The queue tended to <Gloss k="leadlag">move first</Gloss>: this year&apos;s growth in waits went with next year&apos;s rise in burnout (r = {corr(ll.queue_to_burnout.r)}), and the reverse order was weaker (r = {corr(ll.burnout_to_queue.r)}).</>}
      />

      <LoopExplorer loop={loop} labels={loopLabels(loop)} />

      <Section kicker="Recovery" title="Across countries, the staff link rests mainly on the UK">
        <ChartFrame
          title="What moved with the share of the 2021 backlog still present in 2024?"
          subtitle="32 countries, population weighted. Correlation of each change with the unrecovered backlog share."
          note={<Formula><p>Unrecovered backlog share = (2024 wait minus 2019 wait) divided by (2021 wait minus 2019 wait), per country. Each bar is the correlation of that share with the listed change across the 32 countries. A positive bar means more of it went with less recovery.</p></Formula>}
        >
          <CorrBars rows={rc.map((c) => ({ label: c.label, r: c.r }))} highlight={(r) => Math.abs(r.r) >= 0.3} />
        </ChartFrame>
        <p className="mt-4 max-w-3xl text-small text-slate-700">Could this be chance, or one country? <Link href="/robustness/" className="link font-medium">Is the finding real?</Link> runs six checks: a permutation test, bootstrap intervals, the direction of the lead and lag, leaving each country out, a placebo on spend and beds, and whether the link is just the United Kingdom. Without the UK, the vacancy link falls to r = {num(uk.region_without_gbr.drivers.vacancy_rise.r, 2)} across 200 regions, and higher spending becomes the clearest link (r = {num(uk.region_without_gbr.drivers.spend_level.r, 2)}).</p>
      </Section>

      <Section kicker="Workforce" title="Regions with more empty posts reported more burnout">
        <RegionScatter points={sample} income={income} />
        <p className="mt-3 text-small text-slate-700">Across all 1,484 region years r = {corr(loop.within_region.vacancy_burnout_overall)}. Inside each region, removing its own average, r = {corr(loop.within_region.vacancy_burnout)}.</p>
      </Section>

      <Section kicker="Recruitment" title="Some of the best staffed systems lean on doctors trained elsewhere">
        <ChartFrame
          title="What share of each system's doctors trained abroad?"
          subtitle={`Practising doctors trained abroad, ${rec.year}, population weighted across regions. Levels only: the share moved ${num(rec.mean_abs_change_2019_2024, 2)} points on average between 2019 and 2024.`}
          note={<Callout tone="amber" title="Build your own pipeline first; hire from abroad fairly">Train and keep staff locally before recruiting from abroad, and when you do recruit, do it fairly. Because the share barely changes over time, these figures describe each system; they do not show that recruitment drove any recovery.</Callout>}
        >
          <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
            <ul className="space-y-2">
              {[...rec.countries.slice(0, 8), ...rec.countries.filter((c) => ['NGA', 'EGY', 'IND'].includes(c.iso3))].map((c) => (
                <li key={c.iso3} className="grid grid-cols-[140px_1fr_52px] items-center gap-3 text-small">
                  <span className="truncate text-ink-500">{c.name}</span>
                  <span className="block h-3 rounded-r-full" style={{ width: `${(c.share / rec.countries[0].share) * 100}%`, background: INCOME_COLOR[c.income_group] }} />
                  <span className="text-right font-mono tnum">{num(c.share, 1)}%</span>
                </li>
              ))}
            </ul>
            <div>
              <p className="text-small text-slate-500">Average share by income group, mean of countries</p>
              <ul className="mt-3 space-y-3">
                {[...rec.by_income_group].sort((a, b) => b.mean - a.mean).map((g) => (
                  <li key={g.group} className="flex items-baseline justify-between gap-4 border-b border-line pb-2 text-small">
                    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: INCOME_COLOR[g.group] }} />{g.group}</span>
                    <span className="font-mono tnum">{num(g.mean, 1)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </ChartFrame>
      </Section>

      <Section kicker="Order" title="The waiting list tended to move before burnout">
        <ChartFrame
          title="Does the queue lead burnout, or does burnout lead the queue?"
          subtitle={`Year on year changes per region, one year apart. ${ll.queue_to_burnout.n.toLocaleString('en-GB')} region year pairs, 2019 to 2024.`}
          note={<Formula label="How lead and lag is measured"><p>For each region, the change from one year to the next is computed for waits, burnout and vacancies. Each bar correlates this year&apos;s change in the first measure with next year&apos;s change in the second. A clear gap between a pair shows which one tends to move first.</p><p>Burnout and vacancies move in the same year (r = {corr(loop.within_region.vacancy_burnout)}) but neither leads the other, so the diagram draws that link without a time order.</p></Formula>}
        >
          <CorrBars rows={loop.lead_lag.map((x) => ({ label: x.label, r: x.r }))} highlight={(r) => r.r >= 0.3} />
        </ChartFrame>
      </Section>

      <Section kicker="Model" title="Each region compared with itself over time">
        <p className="-mt-3 mb-6 max-w-3xl text-small text-slate-700">A <Gloss k="fixed">fixed effects regression</Gloss> compares each region with itself. Each dot is a <Gloss k="coef">coefficient</Gloss>, the band its <Gloss k="interval">90% interval</Gloss>, and the <Gloss k="p">p value</Gloss> says how likely the link is to be chance.</p>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartFrame title="What is associated with longer elective waits?" subtitle={`Fixed effects regression, ${loop.models.wait.n.toLocaleString('en-GB')} region years. Region and year effects removed.`}>
            <CoefPlot coefs={loop.models.wait.coefficients} unit="weeks of wait" />
          </ChartFrame>
          <ChartFrame title="What is associated with ED 4 hour performance?" subtitle={`Fixed effects regression, ${loop.models.ed.n.toLocaleString('en-GB')} region years. Region and year effects removed.`}>
            <CoefPlot coefs={loop.models.ed.coefficients} unit="ED points" />
          </ChartFrame>
        </div>
        <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
          <Formula label="How the model works">
            <p><Term tech="Fixed effects regression" explain="Region and year dummy variables absorb anything constant within a region or common to a year.">Comparing each region with itself over time</Term>: elective wait (or ED 4 hour %) is regressed on vacancy, burnout, nurses, doctors, beds, log spend and excess deaths, with a separate intercept for each region and each year.</p>
            <p>Errors are clustered by country. Ranges are 90% intervals. Each coefficient was refitted 32 times, leaving one country out each time; the method page lists the spread.</p>
          </Formula>
          <Callout tone="amber" title="Read with care">
            Beds carry a positive sign for waits. Beds and waits both drifted down over the same years, so this reflects a shared trend, not beds causing longer waits. These are associations in simulated data, not proof of cause.
          </Callout>
        </div>
      </Section>

      <NextStep href="/robustness/" label="Is the finding real?" text="Six checks on whether the staff finding could be chance or one country." />
    </>
  )
}
