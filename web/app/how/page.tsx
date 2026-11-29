import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CorrBars } from '@/components/charts/Bars'
import { CoefPlot } from '@/components/charts/CoefPlot'
import { PageHeader } from '@/components/layout/PageHeader'
import { Gloss } from '@/components/ui/Gloss'
import { getData } from '@/lib/data'
import { corr, num, pct, share } from '@/lib/format'
import { M1Widget, M3Widget, M4Widget, M5Widget, M6Widget, M7Widget } from './Widgets'

export const metadata: Metadata = { title: 'How it works', description: 'The ten analysis modules behind Allostat: the idea, the code, a live worked example and what to say if asked.' }

function Code({ children }: { children: string }) {
  return <pre className="mt-2 overflow-x-auto rounded-control bg-ink-500 p-4 font-mono text-[12.5px] leading-relaxed text-ink-50"><code>{children}</code></pre>
}

function Module({ id, title, idea, how, code, example, judge, page, children }: {
  id: string; title: string; idea: React.ReactNode; how: React.ReactNode; code?: string; example: React.ReactNode; judge: React.ReactNode; page?: { href: string; label: string }; children: React.ReactNode
}) {
  return (
    <section id={id.toLowerCase()} className="scroll-mt-32 border-t-2 border-ink-500 pt-5">
      <p className="font-mono text-small text-coral-500">{id}</p>
      <h2 className="mt-1 font-display text-h1 text-ink-500">{title}</h2>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_minmax(0,460px)]">
        <div className="min-w-0 space-y-5 text-body text-slate-700">
          <div><h3 className="text-small font-semibold text-ink-500">The idea</h3><div className="mt-1">{idea}</div></div>
          <div><h3 className="text-small font-semibold text-ink-500">How the code works it out</h3><div className="mt-1">{how}</div>{code ? <Code>{code}</Code> : null}</div>
          <div><h3 className="text-small font-semibold text-ink-500">Worked example, from the data</h3><div className="mt-1">{example}</div></div>
          <blockquote className="bg-teal-50 px-4 py-3 text-teal-700"><p className="text-small font-semibold">If a judge asks</p><div className="mt-1">{judge}</div></blockquote>
          {page ? <Link href={page.href} className="link inline-block text-small font-medium">Open {page.label}</Link> : null}
        </div>
        <div className="min-w-0 lg:sticky lg:top-32 lg:self-start">{children}</div>
      </div>
    </section>
  )
}

export default function HowPage() {
  const b = getData('brief_answers')
  const led = getData('ledger')
  const lp = getData('loop')
  const ld = getData('load')
  const fr = getData('frontier')
  const ws = getData('waste')
  const ew = getData('early_warning')
  const arch = getData('archetypes')
  const sim = getData('simulator')
  const names = Object.fromEntries(getData('summary').countries.map((c) => [c.iso3, c.name]))
  const val = readFileSync(path.join(process.cwd(), 'public', 'data', 'validation_log.md'), 'utf-8')
  const matches = (val.match(/\| yes \|/g) ?? []).length
  const misses = (val.match(/\| NO \|/g) ?? []).length

  const c = Object.fromEntries(led.countries.map((x) => [x.iso3, x]))
  const ll = Object.fromEntries(lp.lead_lag.map((x) => [x.key, x.r]))
  const w = Object.fromEntries(lp.models.wait.coefficients.map((x) => [x.term, x]))
  const k = sim.coefficients.wait
  const gbr = sim.countries.find((x) => x.iso3 === 'GBR')!
  const eg3 = k.vacancy_rate_pct.coef * -3 + k.nurses_per_1000.coef * 1
  const wy = Object.fromEntries(b.backlog.wait_by_year.map((p) => [p.x, p.y]))

  const index = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9']

  return (
    <>
      <PageHeader eyebrow="How it works" finding="Ten modules, one pipeline. Each one explained, then shown working on the real data."
        lede="M1 shows the damage. M2 explains why it stuck. M3 scores who is strained now. M4 and M5 show resources sitting idle. M6 tries to predict who is next. M7 groups similar systems. M8 turns it into a decision. M0 and M9 make sure we answered the brief and got the numbers right." />

      <nav aria-label="Modules" className="sticky top-16 z-20 -mx-4 mb-10 overflow-x-auto border-y border-line bg-paper px-4 py-2 sm:-mx-6 sm:px-6">
        <ul className="flex gap-1">
          {index.map((m) => <li key={m}><a href={`#${m.toLowerCase()}`} className="block rounded-control px-3 py-1.5 font-mono text-small text-slate-700 hover:bg-sunken hover:text-ink-500">{m}</a></li>)}
        </ul>
      </nav>

      <section className="mb-16 grid gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="font-display text-h2 text-ink-500">The foundation every module shares</h2>
          <p className="mt-3 text-body text-slate-700"><strong className="font-semibold text-ink-500">Baseline.</strong> Each region&apos;s own average for 2018 Q1 to 2019 Q4, before the pandemic. Almost everything is measured as distance from a region&apos;s own normal, not from other countries, because a Nigerian region and a Swiss region start in very different places.</p>
          <p className="mt-3 text-body text-slate-700"><strong className="font-semibold text-ink-500">Panel.</strong> One row per region per year: 212 regions by 7 years, 1,484 rows. Performance is quarterly and the staff survey is yearly, so the four quarters are averaged into a year before the join.</p>
        </div>
        <Code>{`# pipeline/load.py
perf_year = quarter.groupby(["system_id", "year"])[PERF_METRICS].mean()
year = perf_year.merge(workforce, on=["system_id", "year"], validate="1:1")
assert len(year) == 1484`}</Code>
      </section>

      <div className="space-y-20">
        <Module id="M0" title="Brief baseline" page={{ href: '/method/', label: 'every answer on the Method page' }}
          idea="Answer the brief's own questions exactly as asked, so no marks are lost for not reading the brief."
          how="Mostly averages grouped by something: pick a column, group it by phase, year or country, take the mean. Overall figures are means across regions; country figures are population weighted."
          code={`perf.groupby("pandemic_phase")["icu_occupancy_pct"].mean()`}
          example={<>That one line gives ICU occupancy of {pct(b.shock.icu_by_phase['Pre-Pandemic'])} before the pandemic, {pct(b.shock.icu_by_phase['Acute Pandemic'])} in the acute phase and {pct(b.shock.icu_by_phase['Post-Pandemic'])} after it.</>}
          judge="We answered every guiding question in the brief, each with a number and the cut we used, before building anything new.">
          <div className="rounded-card border border-line bg-surface p-5">
            <ul className="divide-y divide-line text-small">
              {[
                ['ICU before, acute, after', `${pct(b.shock.icu_by_phase['Pre-Pandemic'])}, ${pct(b.shock.icu_by_phase['Acute Pandemic'])}, ${pct(b.shock.icu_by_phase['Post-Pandemic'])}`],
                ['Lowest ED quarter', `${b.shock.ed_low.quarter}, ${pct(b.shock.ed_low.value)}`],
                ['Respiratory illness back to normal', b.shock.resp_returned ?? 'not yet'],
                ['Elective wait 2019, 2021, 2024', `${num(wy[2019], 1)}, ${num(wy[2021], 1)}, ${num(wy[2024], 1)} wk`],
                ['UK and EU spend per person', `${num(b.spending.uk_mean)} and ${num(b.spending.eu_mean)} USD`],
                ['Burnout peak', `${b.workforce.burnout_peak.year}, ${num(b.workforce.burnout_peak.value, 1)}`],
                ['Vacancy and burnout', `r = ${corr(b.workforce.vacancy_burnout_r)}`],
                ['UK and EU vacancy', `${pct(b.workforce.uk_vacancy_mean)} and ${pct(b.workforce.eu_vacancy_mean)}`],
              ].map(([q, a]) => <li key={q} className="flex justify-between gap-4 py-2"><span className="text-slate-700">{q}</span><span className="text-right font-mono tnum text-ink-500">{a}</span></li>)}
            </ul>
          </div>
        </Module>

        <Module id="M1" title="Shock Ledger, the resilience triangle" page={{ href: '/ledger/', label: 'the Shock Ledger' }}
          idea="Picture a patient's blood pressure chart through a crisis: it drops, stays low, then climbs back or does not. The damage is the area between normal and where the patient actually was. Engineers call this the resilience triangle. We draw it for every region's emergency department and waiting list."
          how={<ol className="list-decimal space-y-1 pl-5"><li>Gap each quarter: distance from baseline in the bad direction.</li><li>Depth: the biggest gap, the worst point.</li><li>Lost capacity: all positive gaps added up, the triangle&apos;s area.</li><li>Still present: the 2024 gap divided by depth.</li><li>Status: 10% or less Recovered, to 50% Recovering, to 100% Stalled, above that Worse than peak.</li></ol>}
          code={`gap = sign * (values - baseline)        # positive means worse
depth = gap[shock_quarters].max()
area = gap[shock_quarters].clip(min=0).sum()
still = gap[2024].mean() / depth`}
          example={<>The United Kingdom went {num(c.GBR.wait.depth, 1)} weeks deep and {share(c.GBR.wait.unrecovered)} of that is still there in 2024, about {num(c.GBR.wait.depth * c.GBR.wait.unrecovered, 1)} extra weeks: Stalled. Germany went {num(c.DEU.wait.depth, 1)} weeks deep, a bigger shock, and {share(c.DEU.wait.unrecovered)} is left: Recovered. Germany was hit harder and recovered; the United Kingdom was hit less and is still stuck.</>}
          judge="We measure recovery against each system's own normal, so a rich and a poor country are judged on the same scale: how much of its own shock is left.">
          <M1Widget countries={led.countries} quarters={led.quarters} />
        </Module>

        <Module id="M2" title="The Loop" page={{ href: '/loop/', label: 'The Loop' }}
          idea="Find out what kept systems from recovering, and in what order things happen."
          how={<ol className="list-decimal space-y-1 pl-5"><li><strong className="font-semibold">Within region correlation.</strong> Subtract each region&apos;s own average first, then correlate, so a region is compared with itself over time.</li><li><strong className="font-semibold">Lead and lag.</strong> This year&apos;s change in waits against next year&apos;s change in burnout, and the reverse.</li><li><strong className="font-semibold">Fixed effects regression.</strong> Waits explained by vacancy, burnout, nurses, doctors, beds, spend and excess deaths together, with each region&apos;s fixed character and each year&apos;s shared shock removed, errors clustered by country.</li></ol>}
          code={`x = burnout - burnout.groupby(system_id).transform("mean")
smf.ols("wait ~ vacancy + burnout + nurses + doctors + beds + log_spend"
        " + excess_deaths + C(system_id) + C(year)", data=panel)
   .fit(cov_type="cluster", cov_kwds={"groups": panel.country_id})`}
          example={<>Burnout and waits move together inside regions at r = {corr(lp.within_region.burnout_wait)}. Queue growth then burnout: {corr(ll.queue_to_burnout)}; burnout then queue: {corr(ll.burnout_to_queue)}, so the queue tends to move first. In the model, one more point of vacancy goes with {num(w.vacancy_rate_pct.coef, 3)} more weeks of wait (p = {num(w.vacancy_rate_pct.p, 3)}) and one more nurse per 1,000 with {num(Math.abs(w.nurses_per_1000.coef), 2)} fewer weeks (p = {num(w.nurses_per_1000.p, 3)}). Spend was not significant (p = {num(w.log_spend.p, 2)}).</>}
          judge="Yes, these are associations in synthetic data, not proof of cause. But we removed each region's own baseline and each year's shared shock, the timing points one way, and the coefficients keep their sign when any single country is left out.">
          <div className="space-y-6 rounded-card border border-line bg-surface p-5">
            <CorrBars rows={lp.lead_lag.slice(0, 2).map((x) => ({ label: x.label, r: x.r }))} highlight={(r) => r.r >= 0.3} />
            <CoefPlot coefs={lp.models.wait.coefficients.filter((x) => ['vacancy_rate_pct', 'nurses_per_1000', 'beds_per_1000', 'log_spend'].includes(x.term))} unit="weeks of wait" />
          </div>
        </Module>

        <Module id="M3" title="Allostatic Load Index" page={{ href: '/load/', label: 'the Load Index' }}
          idea="One strain score per system, like a clinical early warning score that combines heart rate, blood pressure and temperature into one number."
          how="Five strains, each the percentage a region is worse than its own baseline: elective wait, ED shortfall (flipped, because lower is worse), ICU occupancy, burnout and vacancy. The yearly load is their weighted sum, 0.2 each, which is their average. Cumulative load adds the years 2020 to 2024. Regions are split into thirds: High, Elevated, Contained."
          code={`strain_wait = (wait - wait_base) / wait_base
strain_ed   = (ed_base - ed) / ed_base
load = sum(weight[k] * strain[k] for k in components)   # 0.2 each`}
          example={<>The overall average wait was {num(wy[2024], 1)} weeks in 2024 against about {num(wy[2019], 1)} before: (11.7 minus 9.0) divided by 9.0 is a 30% wait strain. Do the same for the other four and average them. The weights are adjustable so a judge can see the ranking is not rigged: moving any one by 0.1 shifts the top five by at most {ld.sensitivity.max_rank_shift} places.</>}
          judge="It is a composite, so we published the weights and let you change them. The top of the ranking barely moves.">
          <M3Widget load={ld} />
        </Module>

        <Module id="M4" title="Efficiency Frontier, Data Envelopment Analysis" page={{ href: '/frontier/', label: 'the Efficiency Frontier' }}
          idea="Two hospitals both cut waits to 10 weeks; one used 50 nurses, the other 80. The first is on the frontier; the second could in principle get the same result with 30 fewer. Data Envelopment Analysis makes that comparison across several inputs at once."
          how={<>Inputs: spend, doctors, nurses and beds. The three outputs (ED %, shortness of waits, staying out of hospital) are combined into one care score, because with three separate outputs {fr.efficient_global_three_outputs} of 32 countries scored 1 and the method could not separate them. For each country a linear programme asks whether some mix of other countries produces at least its care with less input. A score of 0.8 means the same results were possible with 20% less input; slack is the specific excess. It is also run within income groups, so Malawi is not judged against Switzerland.</>}
          code={`# minimise theta subject to
#   sum(lambda_j * inputs_j)  <= theta * inputs_o
#   sum(lambda_j * outputs_j) >= outputs_o,  sum(lambda_j) = 1
linprog(c, A_ub=A, b_ub=b, A_eq=ones, b_eq=[1], method="highs")`}
          example={<>{fr.efficient_global} of 32 systems score 1. The United Kingdom scores {num(fr.countries.find((x) => x.iso3 === 'GBR')!.score, 2)} against all 32, because lower income systems get similar results from far smaller inputs, and {num(fr.countries.find((x) => x.iso3 === 'GBR')!.score_within, 2)} against high income peers. Dropping any one input leaves the scores correlated at r = {fr.robustness.map((x) => num(x.r, 2)).join(', ')}.</>}
          judge="Data Envelopment Analysis is a standard method for comparing the efficiency of hospitals and health systems. We combined the outputs so the frontier could separate countries, ran it within income groups for fairness, and checked it holds when any input is dropped.">
          <M4Widget countries={fr.countries} />
        </Module>

        <Module id="M5" title="Hidden Waste" page={{ href: '/waste/', label: 'Hidden Waste' }}
          idea="The dataset has no columns for waste or supplies, so most teams skip that part of the brief. We work it out from beds, length of stay and readmissions."
          how="Beds from beds per 1,000 and population; admissions from beds, occupancy and stay; avoidable readmissions and long stays against the best quarter of the same income group; beds freed from those bed days; footprint from sourced factors per bed day. Occupancy, 85% by default, is an assumption and is labelled as one."
          code={`admissions = beds * 365 * occupancy / los
avoidable_readmits = admissions * max(0, readmit - readmit_p25) / 100
bed_days = avoidable_readmits * los + admissions * max(0, los - los_p25)
beds_freed = bed_days / (365 * occupancy)`}
          example="Choose a country on the right to see every step with its real numbers. Each avoidable readmission, such as a patient back within a month with the same problem, is a bed day already paid for and spent twice."
          judge="We could not measure waste directly, so we derived it with stated formulas, a labelled assumption and published footprint factors, and every step can be recomputed by hand.">
          <M5Widget w={ws} />
        </Module>

        <Module id="M6" title="Early Warning, the machine learning model" page={{ href: '/load/', label: 'the watch list' }}
          idea="Try to predict which regions get worse next year, before it happens."
          how={<>Gradient boosting builds one small decision tree, looks at what it got wrong, builds a second tree to fix those errors, and repeats a few hundred times. It predicts next year&apos;s change, not the level, and it sees how far each region sits from its own pre pandemic baseline, because regions far from normal tend to drift back. The honest test compares it with &ldquo;next year equals this year&rdquo; on years it never saw, under two designs: an expanding window (train on targets up to 2023, test on 2024) and a fixed split (train 2020 to 2022, test 2023 and 2024). SHAP then shows which inputs pushed each forecast; they add up exactly to every predicted change.</>}
          code={`delta = next_wait - wait_now                      # predict the change
gap_wait = wait_now - wait_baseline                 # distance from its own normal
model.fit(train[FEATURES], train.delta)             # targets up to 2023
forecast = test.wait_now + model.predict(test[FEATURES])
mae_model = mean_absolute_error(test.next_wait, forecast)`}
          example={<>Expanding window: the model missed 2024 waits by {num(ew.model_card.wait.mae.boosted, 2)} weeks on average against {num(ew.model_card.wait.mae.persistence, 2)} for &ldquo;next year equals this year&rdquo;, {num(ew.model_card.wait.improvement_vs_persistence * 100, 0)}% better, and ED by {num(ew.model_card.ed.mae.boosted, 2)} points against {num(ew.model_card.ed.mae.persistence, 2)}. Fixed split: it loses ({num(ew.model_card.wait.designs[1].mae.boosted, 2)} against {num(ew.model_card.wait.designs[1].mae.persistence, 2)} weeks), because every training year was a shock year. Two fixes made the difference: predicting change and adding the gap from baseline. Testing also caught a bug we fixed: with native categorical splits, SHAP did not add up to the forecasts.</>}
          judge="We report both designs. Trained only on pandemic years it loses to the simple rule; once it has seen one calm year it beats it by about a third. With one recovery cycle in the data that is promising, not proven, so we show a watch list, not a promise."
          >
          <M6Widget ew={ew} />
        </Module>

        <Module id="M7" title="Archetypes" page={{ href: '/brief/gbr/', label: 'a country brief' }}
          idea={<><Gloss k="archetypes">Archetypes</Gloss> group countries that behave alike, so each group gets one prescription instead of 32.</>}
          how={<>k means: standardise every feature so dollars do not swamp index points; place k centres; assign each country to its nearest centre; move each centre to the middle of its group; repeat until nothing moves. The silhouette score measures how cleanly the groups separate. Scores were close for k = 3 to 6, so we used k = {arch.k}, the most groups that still read as one plain sentence each.</>}
          code={`Z = StandardScaler().fit_transform(features)
for k in range(3, 7):
    km = KMeans(n_clusters=k, n_init=50, random_state=42).fit(Z)
    silhouette[k] = silhouette_score(Z, km.labels_)`}
          example={<>The United Kingdom sits alone in &ldquo;{arch.groups.find((g) => g.members.includes('GBR'))?.name}&rdquo;. Choose a group on the right to see its members, its profile and its prescription.</>}
          judge={<>The groups are a starting point for the conversation, not a verdict. The structure is weak at every k (silhouette about 0.2 to 0.25), and we say that.</>}>
          <M7Widget arch={arch} names={names} />
        </Module>

        <Module id="M8" title="Retain vs Buy" page={{ href: '/simulate/', label: 'the simulator' }}
          idea="A board has one decision. Should it refill staff posts or buy beds?"
          how="The simulator plugs slider values into the M2 coefficients in the browser. The likely ranges come from the 90% intervals of the same coefficients. Beds get no wait benefit because their coefficient for waits is positive; new beds bring a footprint of extra bed days times the sourced factors."
          code={`change_in_wait = b_vacancy * d_vacancy + b_nurses * d_nurses   # Retain
footprint_beds = d_beds * population * 365 * occupancy * factor   # Buy`}
          example={<>For the United Kingdom, refilling 3 points of vacancy and adding 1 nurse per 1,000: {num(k.vacancy_rate_pct.coef, 3)} &times; (&minus;3) + ({num(k.nurses_per_1000.coef, 3)}) &times; 1 = {num(eg3, 2)} weeks, from {num(gbr.wait, 1)} weeks, with no new material footprint. Adding beds shows no measurable change in waits, only a weak, uncertain link with ED times, and a carbon and waste footprint.</>}
          judge="It is a what if built on associations, with honest ranges that widen as the change grows. Its job is to frame the choice, not to promise an outcome.">
          <div className="rounded-card border border-line bg-surface p-5 text-small">
            <table className="w-full">
              <thead><tr className="border-b-2 border-ink-500 text-left"><th className="py-2 font-semibold">Lever</th><th className="py-2 text-right font-semibold">Wait, weeks</th><th className="py-2 text-right font-semibold">ED, points</th></tr></thead>
              <tbody className="font-mono tnum">
                {([['One point less vacancy', 'vacancy_rate_pct', -1], ['One more nurse per 1,000', 'nurses_per_1000', 1], ['One more bed per 1,000', 'beds_per_1000', 1]] as const).map(([l, key, m]) => (
                  <tr key={key} className="border-b border-line last:border-0"><td className="py-2 font-sans">{l}</td><td className="py-2 text-right">{num(sim.coefficients.wait[key].coef * m, 2)}</td><td className="py-2 text-right">{num(sim.coefficients.ed[key].coef * m, 2)}</td></tr>
                ))}
              </tbody>
            </table>
            <Link href="/simulate/" className="link mt-4 inline-block font-medium">Move the sliders yourself</Link>
          </div>
        </Module>

        <Module id="M9" title="Validation" page={{ href: '/method/', label: 'the full validation log' }}
          idea="Catch our own mistakes before the judges do."
          how="Row counts after every join; every headline number recomputed a second way straight from the raw files; models refitted with each country left out; weight sensitivity; and an automated test suite (python -m pytest) covering the triangle, the frontier on a hand made example, the waste arithmetic, and the early warning model's leakage, SHAP and baseline checks."
          code={`$ python -m pipeline.export     # fails if any check fails
$ python -m pytest -q tests      # 17 tests`}
          example={<>{matches} checks match and {misses} fail in the current validation log, including 5,936 quarterly rows and 1,484 yearly rows after the joins, and 13 headline numbers recomputed from the raw files.</>}
          judge="Every number in the app is recomputed a second way, the pipeline refuses to export if a check fails, and the tests run on every change.">
          <div className="rounded-card border border-line bg-surface p-5">
            <p className="font-mono text-kpi tnum text-ink-500">{matches}<span className="ml-2 text-h3 text-slate-500">checks pass</span></p>
            <p className="mt-1 text-small text-slate-700">{misses === 0 ? 'None fail.' : `${misses} fail.`} Read every line on the Method page.</p>
          </div>
        </Module>
      </div>
    </>
  )
}
