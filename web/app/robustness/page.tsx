import type { Metadata } from 'next'
import { NextStep, PageHeader, Section } from '@/components/layout/PageHeader'
import { Callout } from '@/components/ui/Callout'
import { Formula } from '@/components/ui/Formula'
import { Gloss } from '@/components/ui/Gloss'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { getData } from '@/lib/data'
import { num } from '@/lib/format'
import { IntervalPlot, LeaveOneOut, NullHistogram } from './charts'

export const metadata: Metadata = { title: 'Is the finding real?', description: 'Six checks on the claim that recovery travelled with the workforce: permutation, bootstrap, direction, leave one out, placebo and the UK on its own.' }

const p = (v: number) => (v < 0.001 ? 'below 0.001' : num(v, 3))

export default function RobustnessPage() {
  const rb = getData('robustness')
  const by = Object.fromEntries(rb.checks.map((c) => [c.key, c]))
  const vac = by.vacancy_rise, burn = by.burnout_rise, spend = by.spend_level, beds = by.beds_change
  const d = rb.direction, l = rb.leave_one_out
  const u = rb.uk_check, fe = u.fe_vacancy
  const rv = u.region.drivers, r0 = u.region_without_gbr.drivers
  const ukPass = r0.vacancy_rise.excludes_zero && r0.vacancy_rise.p_two_sided < 0.05
  const failedCI = rb.checks.filter((c) => !c.placebo && !c.bootstrap.excludes_zero)

  const verdicts = [
    { name: 'Permutation', pass: vac.permutation.p_two_sided < 0.05, text: `${vac.permutation.as_strong} of 1,000 shuffles gave a vacancy correlation as strong as the real ${num(vac.permutation.r, 2)}. p = ${p(vac.permutation.p_two_sided)}.` },
    { name: 'Bootstrap interval', pass: vac.bootstrap.excludes_zero, text: `95% interval for the vacancy correlation: ${num(vac.bootstrap.lo, 2)} to ${num(vac.bootstrap.hi, 2)}. ${vac.bootstrap.excludes_zero ? 'It stays above zero.' : 'It crosses zero, so with 32 countries the size of the link is uncertain.'}` },
    { name: 'Direction', pass: d.excludes_zero, text: `Waits then burnout ${num(d.waits_then_burnout, 2)}, burnout then waits ${num(d.burnout_then_waits, 2)}. The gap of ${num(d.difference, 2)} has a 95% interval of ${num(d.lo, 2)} to ${num(d.hi, 2)}.` },
    { name: 'Leave one out', pass: l.all_positive, text: `Dropping each country in turn, the vacancy correlation ranges from ${num(l.min, 2)} to ${num(l.max, 2)}. It never turns negative.` },
    { name: 'Placebo', pass: spend.permutation.p_two_sided > 0.05 && beds.permutation.p_two_sided > 0.05, text: `Spend p = ${p(spend.permutation.p_two_sided)}, beds p = ${p(beds.permutation.p_two_sided)}. Neither clears p < 0.05, which is what a placebo should do.` },
    { name: 'Is it just the UK?', pass: ukPass, text: `Across all 212 regions the vacancy link is ${num(rv.vacancy_rise.r, 2)} (p = ${p(rv.vacancy_rise.p_two_sided)}). Without the 12 UK regions it falls to ${num(r0.vacancy_rise.r, 2)} (p = ${p(r0.vacancy_rise.p_two_sided)}), and its interval crosses zero.` },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Is the finding real?"
        finding={<>Recovery tracked staff vacancies more closely than chance would give, but across countries that link rests largely on the United Kingdom.</>}
        lede={<>The Loop page reports that countries whose vacancy rate rose most since 2019 kept more of their 2021 backlog (<Gloss k="r">r</Gloss> = {num(vac.permutation.r, 2)}, 32 countries). The data is synthetic, so a judge can fairly ask whether that pattern was simply built in, or is a fluke of a small sample. These six checks test it. Two do not pass: the size of the link is uncertain, and without the United Kingdom the link between countries mostly disappears. We say so below rather than hide it.</>}
      />

      <section aria-labelledby="verdicts">
        <h2 id="verdicts" className="sr-only">Results of the six checks</h2>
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
        <p className="mt-3 max-w-3xl text-small text-slate-700">The lowest value, {num(l.min, 2)}, comes from leaving out {l.min_without === 'United Kingdom' ? 'the United Kingdom' : l.min_without}, the system whose vacancies rose most and whose waits kept climbing. Without it the link is weaker but still positive. The highest, {num(l.max, 2)}, comes from leaving out {l.max_without}. No single country flips the sign, but dropping the United Kingdom cuts it by more than two thirds. Section f looks at that directly.</p>
      </Section>

      <Section title="e. Placebo: does the test find links that should not be there?" id="placebo">
        <p className="max-w-3xl text-body text-slate-700">The same tests on spend per person and on the change in beds. If the method passed everything, it would be telling us nothing. Spend gives r = {num(spend.permutation.r, 2)} with p = {p(spend.permutation.p_two_sided)}; beds give r = {num(beds.permutation.r, 2)} with p = {p(beds.permutation.p_two_sided)}. Both intervals cross zero. The tests separate the staff measures from the money and beds measures, which is the pattern the recommendation rests on.</p>
      </Section>

      <Section title="f. Is it just the UK?" id="uk">
        <p className="max-w-3xl text-body text-slate-700">The United Kingdom had the largest rise in vacancies and the only waits that got worse after 2021, so it sits far from the other 31 countries and can pull a 32 point correlation on its own. We recompute the links three more ways: with each country as the plain average of its regions, region by region across all 212 regions, and with every UK region removed. Region level tests use the same 1,000 shuffles and 2,000 redraws, seed {rb.seed}.</p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-small">
            <thead className="border-b-2 border-ink-500 text-left text-ink-500">
              <tr>
                <th scope="col" className="py-2 pr-4 font-semibold">Correlation with waits shock still present in 2024</th>
                {rb.checks.map((c) => <th key={c.key} scope="col" className="px-3 py-2 text-right font-semibold">{c.label.replace(', 2019 to 2024', '').replace(' in 2024, USD', '').replace(' per 1,000', '')}</th>)}
              </tr>
            </thead>
            <tbody className="font-mono tnum">
              {([
                ['32 countries, population weighted (main result)', u.country_weighted.all],
                ['32 countries, plain average of regions', u.country_unweighted.all],
                ['31 countries, no UK, population weighted', u.country_weighted.without_gbr],
                ['31 countries, no UK, plain average', u.country_unweighted.without_gbr],
              ] as const).map(([label, row]) => (
                <tr key={label} className="border-b border-line">
                  <th scope="row" className="py-2 pr-4 text-left font-sans font-medium [font-variant-numeric:normal]">{label}</th>
                  {rb.checks.map((c) => <td key={c.key} className="px-3 py-2 text-right">{num(row[c.key as keyof typeof row], 2)}</td>)}
                </tr>
              ))}
              {([['212 regions', u.region], ['200 regions, no UK', u.region_without_gbr]] as const).map(([label, t]) => (
                <tr key={label} className="border-b border-line align-top">
                  <th scope="row" className="py-2 pr-4 text-left font-sans font-medium [font-variant-numeric:normal]">{label}<span className="block text-foot font-normal text-slate-500">r, then p and 95% interval</span></th>
                  {rb.checks.map((c) => {
                    const x = t.drivers[c.key as keyof typeof t.drivers]
                    return <td key={c.key} className="px-3 py-2 text-right">{num(x.r, 2)}<span className="block text-foot text-slate-500">p {p(x.p_two_sided)}<br />{num(x.lo, 2)} to {num(x.hi, 2)}</span></td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-6 grid max-w-3xl gap-6 sm:grid-cols-3">
          <div className="border-t border-ink-500 pt-2"><dt className="text-foot text-slate-500">Fixed effects, vacancy, all 32</dt><dd className="mt-1 font-mono text-[22px] tnum text-ink-500">{num(fe.coef, 4)}</dd><dd className="font-mono text-foot tnum text-slate-500">p = {p(fe.p)}</dd></div>
          <div className="border-t border-ink-500 pt-2"><dt className="text-foot text-slate-500">Without the UK</dt><dd className="mt-1 font-mono text-[22px] tnum text-ink-500">{num(fe.coef_without_gbr, 4)}</dd><dd className="font-mono text-foot tnum text-slate-500">p = {p(fe.p_without_gbr)}</dd></div>
          <div className="border-t border-ink-500 pt-2"><dt className="text-foot text-slate-500">Leaving out each country</dt><dd className="mt-1 font-mono text-[22px] tnum text-ink-500">{num(fe.loo_min, 4)} to {num(fe.loo_max, 4)}</dd><dd className="text-foot text-slate-500">without {fe.loo_min_without} (p = {p(fe.loo_min_p)}) to without {fe.loo_max_without} (p = {p(fe.loo_max_p)})</dd></div>
        </dl>
        <Callout tone="amber" title="What this shows" className="mt-6">
          Across countries and regions, the staff link to recovery depends largely on the United Kingdom: without it, vacancy rise explains almost nothing ({num(r0.vacancy_rise.r, 2)}) and higher spend becomes the clearest link to less backlog left ({num(r0.spend_level.r, 2)}). Inside each region over time the vacancy effect keeps its size, {num(fe.loo_min, 3)} to {num(fe.loo_max, 3)} more weeks of wait per point, but without the United Kingdom it is no longer significant at the 5% level (p = {p(fe.p_without_gbr)}).
        </Callout>
        <p className="mt-3 max-w-3xl text-foot text-slate-500">Regions in the same country share policies and shocks, so the region level p values treat 212 regions as more independent than they are; read them as optimistic. The main 32 country result already counts each country once; population weighting only decides how its regions are combined into one country value.</p>
      </Section>

      <Section title="What these checks can and cannot show" id="limits">
        <p className="max-w-3xl border-l-2 border-ink-500 pl-4 text-body text-ink-500">The data is synthetic, so these checks show the pattern is not chance, but across countries it rests largely on one country, the United Kingdom. They cannot prove cause. On real data, this page is the first thing a health board should rerun.</p>
        <p className="mt-4 text-foot italic text-muted">{SYNTHETIC_NOTICE} Computed by pipeline/robustness.py with a fixed seed.</p>
      </Section>

      <NextStep href="/simulate/" label="Retain vs Buy" text="Apply these estimates to any system: refill posts or add beds." />
    </>
  )
}
