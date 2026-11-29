import type { Metadata } from 'next'
import { NextStep, PageHeader, Section } from '@/components/layout/PageHeader'
import { Callout } from '@/components/ui/Callout'
import { Formula } from '@/components/ui/Formula'
import { Gloss } from '@/components/ui/Gloss'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { getData } from '@/lib/data'
import { num } from '@/lib/format'
import { IntervalPlot, LeaveOneOut, NullHistogram } from './charts'

export const metadata: Metadata = { title: 'Is the finding real?', description: 'Five checks on the claim that recovery travelled with the workforce: permutation, bootstrap, direction, leave one out and placebo.' }

const p = (v: number) => (v < 0.001 ? 'below 0.001' : num(v, 3))

export default function RobustnessPage() {
  const rb = getData('robustness')
  const by = Object.fromEntries(rb.checks.map((c) => [c.key, c]))
  const vac = by.vacancy_rise, burn = by.burnout_rise, spend = by.spend_level, beds = by.beds_change
  const d = rb.direction, l = rb.leave_one_out
  const failedCI = rb.checks.filter((c) => !c.placebo && !c.bootstrap.excludes_zero)

  const verdicts = [
    { name: 'Permutation', pass: vac.permutation.p_two_sided < 0.05, text: `${vac.permutation.as_strong} of 1,000 shuffles gave a vacancy correlation as strong as the real ${num(vac.permutation.r, 2)}. p = ${p(vac.permutation.p_two_sided)}.` },
    { name: 'Bootstrap interval', pass: vac.bootstrap.excludes_zero, text: `95% interval for the vacancy correlation: ${num(vac.bootstrap.lo, 2)} to ${num(vac.bootstrap.hi, 2)}. ${vac.bootstrap.excludes_zero ? 'It stays above zero.' : 'It crosses zero, so with 32 countries the size of the link is uncertain.'}` },
    { name: 'Direction', pass: d.excludes_zero, text: `Waits then burnout ${num(d.waits_then_burnout, 2)}, burnout then waits ${num(d.burnout_then_waits, 2)}. The gap of ${num(d.difference, 2)} has a 95% interval of ${num(d.lo, 2)} to ${num(d.hi, 2)}.` },
    { name: 'Leave one out', pass: l.all_positive, text: `Dropping each country in turn, the vacancy correlation ranges from ${num(l.min, 2)} to ${num(l.max, 2)}. It never turns negative.` },
    { name: 'Placebo', pass: spend.permutation.p_two_sided > 0.05 && beds.permutation.p_two_sided > 0.05, text: `Spend p = ${p(spend.permutation.p_two_sided)}, beds p = ${p(beds.permutation.p_two_sided)}. Neither clears p < 0.05, which is what a placebo should do.` },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Is the finding real?"
        finding={<>Recovery tracked staff vacancies more closely than chance would give: {vac.permutation.as_strong} of 1,000 shuffles matched it.</>}
        lede={<>The Loop page reports that countries whose vacancy rate rose most since 2019 kept more of their 2021 backlog (<Gloss k="r">r</Gloss> = {num(vac.permutation.r, 2)}, 32 countries). The data is synthetic, so a judge can fairly ask whether that pattern was simply built in, or is a fluke of a small sample. These five checks test it. One of them does not pass cleanly, and we say so below.</>}
      />

      <section aria-labelledby="verdicts">
        <h2 id="verdicts" className="sr-only">Results of the five checks</h2>
        <ol className="border-t-2 border-ink-500">
          {verdicts.map((v, i) => (
            <li key={v.name} className="grid gap-x-6 gap-y-1 border-b border-line py-4 md:grid-cols-[220px_110px_1fr]">
              <p className="text-body font-medium text-ink-500"><span className="mr-2 font-mono text-slate-500">{String.fromCharCode(97 + i)}</span>{v.name}</p>
              <p><span className={v.pass ? 'rounded-chip bg-sage-100 px-2 py-0.5 text-foot font-semibold text-sage-700' : 'rounded-chip bg-amber-100 px-2 py-0.5 text-foot font-semibold text-amber-700'}>{v.pass ? 'Passes' : 'Does not pass'}</span></p>
              <p className="text-small text-slate-700">{v.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Section title="a. Permutation: could a random pairing do this well?" id="permutation">
        <p className="max-w-3xl text-body text-slate-700">We shuffle each measure across the 32 countries, so it no longer belongs to the right country, and recompute its correlation with the backlog left in 2024. Doing this 1,000 times shows how strong a correlation chance alone produces. The red bars are shuffles at least as strong as the real one, in either direction.</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {rb.checks.map((c) => (
            <figure key={c.key} className="border-t border-ink-500 pt-3">
              <figcaption className="text-small font-medium text-ink-500">{c.label}{c.placebo ? <span className="ml-1 font-normal text-slate-500">(placebo)</span> : null}</figcaption>
              <NullHistogram c={c} />
              <p className="font-mono text-foot tnum text-slate-700">{c.permutation.as_strong} of 1,000 as strong, <Gloss k="p">p</Gloss> = {p(c.permutation.p_two_sided)}</p>
            </figure>
          ))}
        </div>
        <div className="mt-6"><Formula>
          <p><Gloss k="permutation">Permutation test</Gloss>: p = (shuffles with |r| at least the real |r|, plus 1) divided by (1,000 plus 1). Seed {rb.seed}, so the result is the same every run. One sided p values, counting only shuffles in the same direction: vacancy {p(vac.permutation.p_one_sided)}, burnout {p(burn.permutation.p_one_sided)}.</p>
          <p>The shuffle is across countries, not regions, because the 0.46 is a country level correlation: one backlog share per country, population weighted from its regions.</p>
        </Formula></div>
      </Section>

      <Section title="b. How precise are the four correlations?" id="bootstrap">
        <p className="max-w-3xl text-body text-slate-700">We redraw the 32 countries with replacement 2,000 times and recompute each correlation. The bar spans the middle 95% of those results; the dot is the real value.</p>
        <div className="mt-6 overflow-x-auto"><IntervalPlot checks={rb.checks} /></div>
        <Callout tone="amber" title="This check does not pass cleanly" className="mt-6">
          {failedCI.length ? <>The 95% <Gloss k="bootstrap">bootstrap interval</Gloss> for {failedCI.map((c) => c.label.charAt(0).toLowerCase() + c.label.slice(1)).join(' and for ')} {failedCI.length > 1 ? 'both cross' : 'crosses'} zero. With only 32 countries, a few systems can swing the estimate a lot. The permutation test says the vacancy link is unlikely to be chance; the interval says we cannot pin down how strong it is. Read the 0.46 as a clear direction, not a precise size.</> : 'All staff measure intervals stay clear of zero.'}
        </Callout>
      </Section>

      <Section title="c. Which comes first, waits or burnout?" id="direction">
        <p className="max-w-3xl text-body text-slate-700">Inside each of the 212 regions, we pair this year&apos;s change in one measure with next year&apos;s change in the other ({d.pairs.toLocaleString('en-GB')} pairs). A longer queue this year goes with more burnout the next (r = {num(d.waits_then_burnout, 2)}). More burnout this year goes with a longer queue the next more weakly (r = {num(d.burnout_then_waits, 2)}). So the order in this data is waits first, then burnout.</p>
        <dl className="mt-6 grid max-w-3xl grid-cols-3 gap-6">
          <div className="border-t border-ink-500 pt-2"><dt className="text-foot text-slate-500">Waits, then burnout</dt><dd className="mt-1 font-mono text-[26px] tnum text-ink-500">{num(d.waits_then_burnout, 2)}</dd></div>
          <div className="border-t border-ink-500 pt-2"><dt className="text-foot text-slate-500">Burnout, then waits</dt><dd className="mt-1 font-mono text-[26px] tnum text-ink-500">{num(d.burnout_then_waits, 2)}</dd></div>
          <div className="border-t border-ink-500 pt-2"><dt className="text-foot text-slate-500">Difference, 95% interval</dt><dd className="mt-1 font-mono text-[26px] tnum text-ink-500">{num(d.difference, 2)}</dd><dd className="font-mono text-foot tnum text-slate-500">{num(d.lo, 2)} to {num(d.hi, 2)}</dd></div>
        </dl>
        <p className="mt-4 max-w-3xl text-small text-slate-500">The interval comes from redrawing whole regions {d.n.toLocaleString('en-GB')} times, so each region&apos;s years stay together. It stays above zero, so the waits first ordering is not a fluke of the sample.</p>
      </Section>

      <Section title="d. Does one country drive it?" id="leave-one-out">
        <p className="max-w-3xl text-body text-slate-700">We recompute the vacancy correlation 32 times, each time without one country. If a single system were carrying the result, dropping it would collapse the number.</p>
        <div className="mt-6 overflow-x-auto"><LeaveOneOut l={l} full={vac.permutation.r} /></div>
        <p className="mt-3 max-w-3xl text-small text-slate-700">The lowest value, {num(l.min, 2)}, comes from leaving out {l.min_without === 'United Kingdom' ? 'the United Kingdom' : l.min_without}, the system whose vacancies rose most and whose waits kept climbing. Without it the link is weaker but still positive. The highest, {num(l.max, 2)}, comes from leaving out {l.max_without}. No single country flips the sign.</p>
      </Section>

      <Section title="e. Placebo: does the test find links that should not be there?" id="placebo">
        <p className="max-w-3xl text-body text-slate-700">The same tests on spend per person and on the change in beds. If the method passed everything, it would be telling us nothing. Spend gives r = {num(spend.permutation.r, 2)} with p = {p(spend.permutation.p_two_sided)}; beds give r = {num(beds.permutation.r, 2)} with p = {p(beds.permutation.p_two_sided)}. Both intervals cross zero. The tests separate the staff measures from the money and beds measures, which is the pattern the recommendation rests on.</p>
      </Section>

      <Section title="What these checks can and cannot show" id="limits">
        <p className="max-w-3xl border-l-2 border-ink-500 pl-4 text-body text-ink-500">The data is synthetic, so these checks show the pattern is consistent and not driven by one country or by chance. They cannot prove cause. On real data, this page is the first thing a health board should rerun.</p>
        <p className="mt-4 text-foot italic text-muted">{SYNTHETIC_NOTICE} Computed by pipeline/robustness.py with a fixed seed.</p>
      </Section>

      <NextStep href="/simulate/" label="Retain vs Buy" text="Apply these estimates to any system: refill posts or add beds." />
    </>
  )
}
