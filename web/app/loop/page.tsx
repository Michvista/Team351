import type { Metadata } from 'next'
import { NextStep, PageHeader, Section } from '@/components/layout/PageHeader'
import { CorrBars } from '@/components/charts/Bars'
import { CoefPlot } from '@/components/charts/CoefPlot'
import { ChartFrame } from '@/components/ui/ChartFrame'
import { Callout } from '@/components/ui/Callout'
import { Formula } from '@/components/ui/Formula'
import { Term } from '@/components/ui/Term'
import { getData } from '@/lib/data'
import { corr } from '@/lib/format'
import { loopLabels } from '@/lib/loopLabels'
import { LoopExplorer } from './LoopClient'
import { RegionScatter } from '@/components/charts/RegionScatter'

export const metadata: Metadata = { title: 'The Loop', description: 'Queue, burnout, vacancy, capacity: the mechanism that kept systems from recovering.' }

export default function LoopPage() {
  const loop = getData('loop')
  const ll = Object.fromEntries(loop.lead_lag.map((x) => [x.key, x]))
  const rc = loop.recovery.correlations
  const sample = loop.scatter
  const income = Object.fromEntries(getData('summary').countries.map((c) => [c.iso3, c.income_group]))

  return (
    <>
      <PageHeader
        eyebrow="The Loop"
        finding="Where waiting lists grew, staff burnout rose the following year, and vacancies rose with it."
        lede={<>Inside each region, burnout rose and fell with the waiting list (r = {corr(loop.within_region.burnout_wait)}). The queue tended to move first: this year&apos;s growth in waits went with next year&apos;s rise in burnout (r = {corr(ll.queue_to_burnout.r)}), and the reverse order was weaker (r = {corr(ll.burnout_to_queue.r)}).</>}
      />

      <LoopExplorer loop={loop} labels={loopLabels(loop)} />

      <Section kicker="Recovery" title="Countries whose vacancies rose kept more of their backlog">
        <ChartFrame
          title="What moved with the share of the 2021 backlog still present in 2024?"
          subtitle="32 countries, population weighted. Correlation of each change with the unrecovered backlog share."
          note={<Formula><p>Unrecovered backlog share = (2024 wait minus 2019 wait) divided by (2021 wait minus 2019 wait), per country. Each bar is the correlation of that share with the listed change across the 32 countries. A positive bar means more of it went with less recovery.</p></Formula>}
        >
          <CorrBars rows={rc.map((c) => ({ label: c.label, r: c.r }))} highlight={(r) => Math.abs(r.r) >= 0.3} />
        </ChartFrame>
      </Section>

      <Section kicker="Workforce" title="Regions with more empty posts reported more burnout">
        <RegionScatter points={sample} income={income} />
        <p className="mt-3 text-small text-slate-700">Across all 1,484 region years r = {corr(loop.within_region.vacancy_burnout_overall)}. Inside each region, removing its own average, r = {corr(loop.within_region.vacancy_burnout)}.</p>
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

      <NextStep href="/simulate/" label="Retain vs Buy" text="Apply these estimates to any system: refill posts or add beds." />
    </>
  )
}
