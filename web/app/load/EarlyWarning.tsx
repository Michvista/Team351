import { Callout } from '@/components/ui/Callout'
import { Gloss } from '@/components/ui/Gloss'
import { ChartFrame } from '@/components/ui/ChartFrame'
import { Formula } from '@/components/ui/Formula'
import { Term } from '@/components/ui/Term'
import { num, signed } from '@/lib/format'
import type { EarlyWarningData } from '@/lib/types'

export function EarlyWarning({ ew }: { ew: EarlyWarningData }) {
  const mc = ew.model_card
  const fixed = (k: 'wait' | 'ed') => mc[k].designs.find((d) => d.label === 'Fixed split')!
  const top = ew.regions.slice(0, 12)
  return (
    <div className="space-y-6">
      <Callout tone={mc.wait.beats_persistence ? 'teal' : 'coral'} title={mc.wait.beats_persistence ? 'The model beats the simple baseline when it has seen a calm year' : 'The model did not beat the simple baseline'}>
        Tested on 2024 after training on every earlier year, the <Gloss k="boosting">early warning model</Gloss> missed waits by {num(mc.wait.mae.boosted, 2)} weeks on average against {num(mc.wait.mae.persistence, 2)} for &ldquo;next year equals this year&rdquo;, the <Gloss k="persistence">persistence baseline</Gloss> ({num(mc.wait.improvement_vs_persistence * 100, 0)}% better), and ED by {num(mc.ed.mae.boosted, 2)} points against {num(mc.ed.mae.persistence, 2)}.
        Trained only on the shock years 2020 to 2022 and tested on 2023 and 2024, it loses ({num(fixed('wait').mae.boosted, 2)} against {num(fixed('wait').mae.persistence, 2)} weeks): it never saw a calm year. Both results are in the model card. It is still a watch list, not a promise.
      </Callout>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <ChartFrame title="Which regions do the strain signals point to for 2025?" subtitle="Top 12 of 212 regions, ranked by projected change in wait and ED relative to every other region.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-small">
              <thead className="border-b-2 border-ink-500 bg-paper text-left text-ink-500">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">#</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Region</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Wait 2024 to 2025</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">ED 2024 to 2025</th>
                  <th scope="col" className="px-3 py-2 font-semibold"><Gloss k="shap">Main signals</Gloss></th>
                </tr>
              </thead>
              <tbody>
                {top.map((r, i) => (
                  <tr key={r.id} className="border-b border-line">
                    <td className="px-3 py-2 font-mono tnum text-slate-500">{r.rank}</td>
                    <td className="px-3 py-2"><a href={`/brief/${r.iso3.toLowerCase()}/`} className="hover:underline">{r.name}</a></td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-mono tnum">{num(r.wait_2024, 1)} <span className="text-slate-500">to</span> {num(r.wait_2025, 1)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-mono tnum">{num(r.ed_2024, 1)} <span className="text-slate-500">to</span> {num(r.ed_2025, 1)}</td>
                    <td className="px-3 py-2 text-foot text-slate-700">{r.drivers.map((d) => d.feature).join(', ') || 'None stand out'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartFrame>
        <section className="border-t-2 border-ink-500 pt-4">
          <h3 className="text-h3">Model card: average error on held out years</h3>
          <p className="mt-1 text-small text-slate-500">{mc.validation}</p>
          <table className="mt-4 w-full text-small">
            <thead><tr className="border-b border-line text-left text-slate-500"><th className="py-2 font-medium">Design and model</th><th className="py-2 text-right font-medium">Wait, wk</th><th className="py-2 text-right font-medium">ED, pts</th></tr></thead>
            <tbody className="font-mono tnum">
              {mc.wait.designs.map((dw, di) => {
                const de = mc.ed.designs[di]
                return ([['Next year equals this year', 'persistence'], ['Linear model', 'linear'], ['Early warning model', 'boosted']] as const).map(([label, k], ri) => (
                  <tr key={`${dw.label}-${k}`} className={ri === 2 ? 'border-b-2 border-line' : 'border-b border-line'}>
                    <td className="py-1.5 font-sans">{ri === 0 ? <span className="block text-foot font-semibold text-ink-500">{dw.label}: train {dw.train_targets}, test {dw.test_targets}</span> : null}{label}</td>
                    <td className={`py-1.5 text-right ${dw.best === k ? 'font-semibold text-sage-700' : ''}`}>{num(dw.mae[k], 2)}</td>
                    <td className={`py-1.5 text-right ${de.best === k ? 'font-semibold text-sage-700' : ''}`}>{num(de.mae[k], 2)}</td>
                  </tr>
                ))
              })}
            </tbody>
          </table>
          <p className="mt-2 text-foot text-slate-500">Average absolute error on held out years. Lowest in each design in green. The model predicts next year&apos;s change and adds it to this year&apos;s value. Seed {mc.seed}.</p>
          <h3 className="mt-6 text-h3">What drives the forecasts</h3>
          <ul className="mt-3 space-y-2">
            {ew.importance.wait.slice(0, 5).map((f) => {
              const max = ew.importance.wait[0].value
              return (
                <li key={f.feature} className="text-small">
                  <div className="flex justify-between"><span>{f.feature}</span><span className="font-mono tnum text-slate-500">{num(f.value, 2)} wk</span></div>
                  <span className="mt-1 block h-1.5 rounded-full bg-teal-500" style={{ width: `${(f.value / max) * 100}%` }} />
                </li>
              )
            })}
          </ul>
          <div className="mt-6"><Formula label="Model details">
            <p>{mc.model}. Rows: {mc.rows}.</p>
            <p>Features: {mc.features.join(', ')}.</p>
            <p>{mc.explain} Bars show mean absolute SHAP value for the wait model, in weeks.</p>
          </Formula></div>
        </section>
      </div>
    </div>
  )
}
