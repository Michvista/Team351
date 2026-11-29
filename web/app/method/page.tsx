import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Metadata } from 'next'
import { DownloadIcon, ExternalIcon } from '@/components/icons'
import { PageHeader, Section } from '@/components/layout/PageHeader'
import { NOTEBOOK_URL, REPO_URL } from '@/components/layout/nav'
import { Card } from '@/components/ui/Card'
import { Gloss } from '@/components/ui/Gloss'
import { Callout } from '@/components/ui/Callout'
import { getData, DATA_FILES } from '@/lib/data'
import { corr, num, pct, share } from '@/lib/format'

export const metadata: Metadata = { title: 'Method and Data', description: 'Every formula, assumption and limitation behind Allostat, with the data files to download.' }

function MdTable({ lines }: { lines: string[] }) {
  const rows = lines.filter((l, i) => i !== 1).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()))
  const [head, ...body] = rows
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-small">
        <thead><tr className="border-b border-line text-left text-slate-500">{head.map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
        <tbody>{body.map((r, i) => <tr key={i} className="border-b border-line last:border-0">{r.map((c, j) => <td key={j} className={`py-2 pr-4 ${j > 0 && /^[\d,.\-−]+$/.test(c) ? 'font-mono tnum' : ''} ${c === 'NO' || c === 'no' ? 'text-coral-700' : ''}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

function ValidationLog() {
  const md = readFileSync(path.join(process.cwd(), 'public', 'data', 'validation_log.md'), 'utf-8')
  const blocks: { h: string; table: string[]; bullets: string[]; text: string[] }[] = []
  for (const line of md.split('\n')) {
    if (line.startsWith('## ')) blocks.push({ h: line.slice(3), table: [], bullets: [], text: [] })
    else if (!blocks.length) continue
    else if (line.startsWith('|')) blocks[blocks.length - 1].table.push(line)
    else if (line.startsWith('- ')) blocks[blocks.length - 1].bullets.push(line.slice(2).replace(/`/g, ''))
    else if (line.trim()) blocks[blocks.length - 1].text.push(line)
  }
  return (
    <div className="space-y-6">
      {blocks.map((b) => (
        <Card key={b.h}>
          <h3 className="text-h3">{b.h}</h3>
          <div className="mt-4">
            {b.table.length ? <MdTable lines={b.table} /> : null}
            {b.bullets.length ? <ul className="list-disc space-y-2 pl-5 text-small text-slate-700">{b.bullets.map((x) => <li key={x}>{x}</li>)}</ul> : null}
            {b.text.map((t) => <p key={t} className="mt-3 text-small font-semibold">{t}</p>)}
          </div>
        </Card>
      ))}
    </div>
  )
}

const MODULES = [
  ['M0', 'Brief baseline', 'Every guiding question in the five analysis areas, each with a number.', 'Means across regions for "overall" figures; population weighted means for countries.'],
  ['M1', 'Shock Ledger', 'How deep the shock was, how long it lasted, and who recovered.', 'Gap = value minus 2018 to 2019 baseline (reversed for ED). Depth = largest gap from 2020 Q2. Lost capacity = sum of positive gaps. Still present = mean 2024 gap / depth.'],
  ['M2', 'The Loop', 'What kept systems from recovering, and in what order.', 'Within region correlations; one year lead and lag of changes; fixed effects OLS with region and year effects, errors clustered by country.'],
  ['M3', 'Load Index', 'Which systems carry the most accumulated strain.', 'Strain = (value minus baseline) / baseline for wait, ICU, burnout, vacancy; (baseline minus value) / baseline for ED. Load = weighted sum, 0.2 each by default.'],
  ['M4', 'Efficiency Frontier', 'Who gets the most care from money, staff and beds.', 'Input oriented DEA with variable returns to scale, solved by linear programming. Inputs: spend, doctors, nurses, beds. Output: combined care score.'],
  ['M5', 'Hidden Waste', 'Capacity lost to avoidable bed days, and its footprint.', 'Admissions = beds x 365 x occupancy / stay. Avoidable bed days against the income group 25th percentile on readmissions and stay. Footprint = bed days x sourced factors.'],
  ['M6', 'Early Warning', 'Which regions are heading for trouble in 2025.', 'Gradient boosting per target, compared with a linear model and "next year equals this year" on held out years 2023 and 2024. SHAP values explain each forecast.'],
  ['M7', 'Archetypes', 'Which systems behave alike.', 'KMeans on seven standardised country features, k = 3 to 6 tested by silhouette score; k = 4 chosen for groups that read as one sentence.'],
  ['M8', 'Retain vs Buy', 'Refill staff posts or add beds?', 'M2 coefficients applied to the chosen moves, ranges from the 90% intervals. Footprint of new beds from M5 factors.'],
  ['M9', 'Validation', 'Are the numbers right and the claims fair?', 'Row counts, a second route to every headline number from the raw files, leave one country out refits, weight sensitivity.'],
]

const GLOSSARY = [
  ['Accumulated strain', 'Allostatic load'], ['Lost capacity area', 'Resilience triangle'], ['Did not bounce back', 'Hysteresis'],
  ['Efficiency score: results for the resources used', 'Data Envelopment Analysis'], ['Resources sitting above what the results need', 'Input slack'],
  ['Comparing each region with itself over time', 'Fixed effects regression'], ['How closely two things move together', 'Correlation r'], ['Which one moves first', 'Lead and lag'],
  ['What pushed this forecast up or down', 'SHAP values'], ['The early warning model', 'Gradient boosting'], ['How cleanly the groups separate', 'Silhouette score'],
  ['Likely range', 'Confidence interval'], ['One bed used for one day', 'Bed day'],
]

export default function MethodPage() {
  const b = getData('brief_answers')
  const sim = getData('simulator')
  const waste = getData('waste')
  const ledger = getData('ledger')
  const wy = Object.fromEntries(b.backlog.wait_by_year.map((p) => [p.x, p.y]))
  const ukEu = b.backlog.uk_vs_eu
  const after22 = b.workforce.burnout_after_2022
  const b22 = after22.find((x) => x.year === 2022)!, b24 = after22.find((x) => x.year === 2024)!
  const nordic = ['SWE', 'NOR', 'DNK', 'FIN', 'DEU'].map((i) => `${i} ${share(b.backlog.excess_left_2024[i], 1)}`).join(', ')
  const cvd = Object.entries(b.disease.cvd_slope_per_year).map(([k, v]) => `${k.replace(' Region', '').replace('Region of the ', '')} ${num(v, 2)}`).join('; ')
  const dia = Object.entries(b.disease.diabetes_slope_per_year).map(([k, v]) => `${k.replace(' Region', '').replace('Region of the ', '')} ${num(v, 2)}`).join('; ')
  const los = b.flat.los_by_year, rd = b.flat.readmission_by_year

  const answers: [string, string, string][] = [
    ['Pandemic shock', 'ICU occupancy before and during the acute phase', `Mean ICU occupancy rose from ${pct(b.shock.icu_by_phase['Pre-Pandemic'])} before the pandemic to ${pct(b.shock.icu_by_phase['Acute Pandemic'])} in the acute phase, and was back at ${pct(b.shock.icu_by_phase['Post-Pandemic'])} after it. The rise ranged from ${num(Math.min(...b.shock.icu_by_country.map((c) => c.acute - c.before)), 1)} to ${num(Math.max(...b.shock.icu_by_country.map((c) => c.acute - c.before)), 1)} points by country.`],
    ['Pandemic shock', 'When ED 4 hour performance fell furthest', `The lowest quarter was ${b.shock.ed_low.quarter} at ${pct(b.shock.ed_low.value)}, against ${pct(b.shock.ed_low.mean_2019)} in 2019. ${b.shock.ed_worst_quarter_by_phase.Recovery ?? 0} of 32 countries hit their worst quarter in the Recovery phase, not the acute phase.`],
    ['Pandemic shock', 'Respiratory illness through the phases', `Recorded respiratory illness peaked at ${pct(b.shock.resp_peak.value, 2)} in ${b.shock.resp_peak.quarter} and returned within 0.1 points of its 2018 to 2019 level (${pct(b.shock.resp_baseline, 2)}) in ${b.shock.resp_returned}.`],
    ['Elective backlog', 'Waits in 2019 and 2021, and countries that moved alike', `Mean elective wait went from ${num(wy[2019], 1)} weeks in 2019 to ${num(wy[2021], 1)} in 2021. ${b.backlog.countries_similar_change} of ${b.backlog.countries_total} countries changed within one standard deviation (${num(b.backlog.change_sd, 1)} weeks) of the median change (${num(b.backlog.change_median, 1)} weeks).`],
    ['Elective backlog', 'Nordics and Germany after 2021', `Share of the 2021 excess wait still present in 2024: ${nordic}. All five cleared almost all of it.`],
    ['Elective backlog', 'United Kingdom against 2019 and the EU', `UK waits were ${num(b.backlog.uk_2019, 1)} weeks in 2019 and ${num(ukEu[ukEu.length - 1].uk, 1)} in 2024, against an EU mean of ${num(ukEu[ukEu.length - 1].eu, 1)}. The UK is the only system whose waits rose after 2021.`],
    ['Spending', 'UK against EU, whole period and by year', `UK spend averaged ${num(b.spending.uk_mean)} USD per person against ${num(b.spending.eu_mean)} for EU members. UK spend was below the EU mean in ${b.spending.by_year.filter((y) => y.uk < y.eu).length} of 7 years.`],
    ['Workforce', 'Burnout by year and its peak', `Burnout peaked in ${b.workforce.burnout_peak.year} at ${num(b.workforce.burnout_peak.value, 1)} index points.`],
    ['Workforce', 'Vacancy against burnout', `Across 1,484 region survey years r = ${corr(b.workforce.vacancy_burnout_r)}; inside regions r = ${corr(b.workforce.vacancy_burnout_r_within)}. Burnout rises ${num(b.workforce.vacancy_burnout_fit.slope, 2)} points per point of vacancy.`],
    ['Workforce', 'UK against EU vacancies', `UK vacancy averaged ${pct(b.workforce.uk_vacancy_mean)} against ${pct(b.workforce.eu_vacancy_mean)} for EU members.`],
    ['Workforce', 'Burnout after 2022: UK against other high income', `UK burnout went from ${num(b22.uk, 1)} in 2022 to ${num(b24.uk, 1)} in 2024; other high income systems went from ${num(b22.other_high_income, 1)} to ${num(b24.other_high_income, 1)}.`],
    ['Disease trends', 'Cardiovascular disease by WHO region', `Recorded prevalence rose in every WHO region, in points per year: ${cvd}. Crude rates: older populations show more.`],
    ['Disease trends', 'Diabetes by WHO region', `Age adjusted diabetes prevalence, points per year: ${dia}.`],
    ['Disease trends', 'Cancer incidence, high against low income', `Recorded incidence changed by ${num(b.disease.cancer_slope_per_year['High income'], 1)} per 100,000 a year in high income countries and ${num(b.disease.cancer_slope_per_year['Low income'], 1)} in low income countries. "Recorded" matters: low income rates are low partly because fewer cancers are diagnosed and registered, and because populations are younger, not only because fewer occur.`],
    ['No pattern', 'Length of stay and readmissions', `Neither moved with the pandemic: length of stay ${num(Math.min(...los.map((x) => x.y)), 2)} to ${num(Math.max(...los.map((x) => x.y)), 2)} days and readmissions ${num(Math.min(...rd.map((x) => x.y)), 1)}% to ${num(Math.max(...rd.map((x) => x.y)), 1)}% across all seven years.`],
  ]

  return (
    <>
      <PageHeader eyebrow="Method and Data" finding="How each number in Allostat was calculated, and what it cannot tell you."
        lede={<>One Python pipeline reads the five raw tables, does all the maths once and writes small JSON files. The app only reads those files. Run it yourself with <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-[15px]">python -m pipeline.export</code>.</>} />

      <Callout tone="amber" title="Synthetic data">
        <Gloss k="synthetic">{null}</Gloss>{' '}
        The dataset was simulated for the 10Alytics Global Hackathon 2026. Country names and reference attributes are real; every performance, workforce and spending figure is simulated, and the regions are fictional. Nothing here is real world evidence.
      </Callout>

      <Section kicker="The brief, answered" title="Every guiding question, with its number">
        <div className="overflow-x-auto">
          <table className="w-full text-small">
            <thead className="border-b-2 border-ink-500 bg-paper text-left text-ink-500"><tr><th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Area</th><th scope="col" className="px-4 py-3 font-semibold">Question</th><th scope="col" className="px-4 py-3 font-semibold">Answer</th></tr></thead>
            <tbody>{answers.map(([a, q, ans], i) => (
              <tr key={q} className="border-b border-line align-top">
                <td className="hidden whitespace-nowrap px-4 py-3 text-slate-500 md:table-cell">{a}</td>
                <th scope="row" className="w-1/4 px-4 py-3 text-left font-medium">{q}</th>
                <td className="px-4 py-3 text-slate-700">{ans}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-3 text-foot text-slate-500">&ldquo;Overall&rdquo; figures are means across the 212 regions. Country figures are population weighted. EU means use EU member regions.</p>
      </Section>

      <Section kicker="Modules" title="The ten analysis modules">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-small">
            <thead className="border-b-2 border-ink-500 text-left"><tr><th className="py-2 pr-4 font-semibold">Module</th><th className="py-2 pr-4 font-semibold">Question</th><th className="py-2 font-semibold">How</th></tr></thead>
            <tbody>
              {MODULES.map(([id, name, q, how]) => (
                <tr key={id} className="border-b border-line align-top">
                  <th scope="row" className="whitespace-nowrap py-3 pr-4 text-left font-medium"><span className="font-mono text-slate-500">{id}</span> {name}</th>
                  <td className="py-3 pr-4 text-ink-500">{q}</td>
                  <td className="py-3 text-slate-700">{how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section kicker="Assumptions" title="What we assumed, and where you can change it">
        <Card>
          <table className="w-full text-small">
            <thead><tr className="border-b border-line text-left text-slate-500"><th className="py-2 pr-4 font-medium">Assumption</th><th className="py-2 pr-4 font-medium">Value</th><th className="py-2 font-medium">Where</th></tr></thead>
            <tbody>
              <tr className="border-b border-line"><td className="py-2 pr-4">Bed occupancy</td><td className="py-2 pr-4 font-mono">{num(waste.occupancy_default * 100)}%</td><td className="py-2">Slider on Hidden Waste</td></tr>
              <tr className="border-b border-line"><td className="py-2 pr-4">Load Index weights</td><td className="py-2 pr-4 font-mono">0.2 each</td><td className="py-2">Sliders on Load Index</td></tr>
              <tr className="border-b border-line"><td className="py-2 pr-4">Peer benchmark for avoidable bed days</td><td className="py-2 pr-4">25th percentile of the income group</td><td className="py-2">Fixed</td></tr>
              <tr className="border-b border-line"><td className="py-2 pr-4">Baseline period</td><td className="py-2 pr-4">2018 Q1 to 2019 Q4</td><td className="py-2">Fixed</td></tr>
              <tr className="border-b border-line"><td className="py-2 pr-4">Recovery status thresholds</td><td className="py-2 pr-4">10%, 50%, 100% still present</td><td className="py-2">Fixed</td></tr>
              {sim.factors.map((f) => <tr key={f.key} className="border-b border-line last:border-0"><td className="py-2 pr-4">{f.label} per bed day</td><td className="py-2 pr-4 font-mono">{num(f.value, f.value < 10 ? 1 : 0)} {f.unit.replace(' per bed day', '')}</td><td className="py-2">Sources on Hidden Waste</td></tr>)}
            </tbody>
          </table>
        </Card>
      </Section>

      <Section kicker="Plain words" title="Glossary">
        <Card>
          <dl className="grid gap-x-8 gap-y-3 text-small sm:grid-cols-2">
            {GLOSSARY.map(([plain, tech]) => <div key={tech} className="flex justify-between gap-4 border-b border-line pb-2"><dt className="text-ink-500">{plain}</dt><dd className="text-right text-slate-500">{tech}</dd></div>)}
          </dl>
        </Card>
      </Section>

      <Section kicker="Validation" title="The checks, as run">
        <ValidationLog />
      </Section>

      <Section kicker="Limitations" title="What this cannot tell you">
        <Card>
          <ul className="list-disc space-y-2 pl-5 text-small text-slate-700">
            <li>Every figure is simulated. Patterns show how the scenario was built, not how real systems behave.</li>
            <li>All relationships are associations. Region and year effects remove fixed differences and shared shocks, not every confounder.</li>
            <li>Disease rates are crude, not age standardised, except diabetes. Older countries look sicker.</li>
            <li>30 day readmissions stand in for failed or unsafe stays; the data has no infection or ward hygiene measures.</li>
            <li>There are no supply, equipment or waste columns. Hidden Waste uses stated formulas and published footprint factors.</li>
            <li>Japan and South Korea report long stays that include long term care, so their excess stay is overstated.</li>
            <li>Excess mortality for 2024 is an estimate in the source.</li>
            <li>The early warning model beats &ldquo;next year equals this year&rdquo; when tested on 2024 after training on every earlier year, but loses when trained only on the 2020 to 2022 shock years. One recovery cycle is too little to call it proven, so its list is a watch list.</li>
          </ul>
        </Card>
      </Section>

      <Section kicker="Data" title="Download every file">
        <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
          <Card>
            <ul className="grid gap-2 text-small sm:grid-cols-2">
              {DATA_FILES.map((f) => <li key={f}><a className="link inline-flex items-center gap-2" href={`/data/${f}.json`} download><DownloadIcon size={16} />{f}.json</a></li>)}
            </ul>
          </Card>
          <Card>
            <ul className="space-y-2 text-small">
              <li><a className="link inline-flex items-center gap-2" href={NOTEBOOK_URL} target="_blank" rel="noreferrer">Analysis notebook <ExternalIcon size={14} /></a></li>
              <li><a className="link inline-flex items-center gap-2" href={`${REPO_URL}/tree/main/data`} target="_blank" rel="noreferrer">Raw and processed CSVs <ExternalIcon size={14} /></a></li>
              <li><a className="link inline-flex items-center gap-2" href={`${REPO_URL}/tree/main/pipeline`} target="_blank" rel="noreferrer">Pipeline source <ExternalIcon size={14} /></a></li>
            </ul>
          </Card>
        </div>
      </Section>
    </>
  )
}
