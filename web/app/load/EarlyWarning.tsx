import { Callout } from '@/components/ui/Callout'
import { Gloss } from '@/components/ui/Gloss'
import { WatchLists } from '@/components/WatchLists'
import { Formula } from '@/components/ui/Formula'
import { Term } from '@/components/ui/Term'
import { num, signed } from '@/lib/format'
import type { EarlyWarningData } from '@/lib/types'

export function EarlyWarning({ ew, limit }: { ew: EarlyWarningData; limit?: number }) {
  const mc = ew.model_card
  const fixed = (k: 'wait' | 'ed') => mc[k].designs.find((d) => d.label === 'Fixed split')!
  return (
    <div className="space-y-6">
      <Callout tone={mc.wait.beats_persistence ? 'teal' : 'coral'} title={mc.wait.beats_persistence ? 'The model beats the simple baseline when it has seen a calm year' : 'The model did not beat the simple baseline'}>
        Tested on 2024 after training on every earlier year, the <Gloss k="boosting">early warning model</Gloss> missed waits by {num(mc.wait.mae.boosted, 2)} weeks on average against {num(mc.wait.mae.persistence, 2)} for &ldquo;next year equals this year&rdquo;, the <Gloss k="persistence">persistence baseline</Gloss> ({num(mc.wait.improvement_vs_persistence * 100, 0)}% better), and ED by {num(mc.ed.mae.boosted, 2)} points against {num(mc.ed.mae.persistence, 2)}.
        Trained only on the shock years 2020 to 2022 and tested on 2023 and 2024, it loses ({num(fixed('wait').mae.boosted, 2)} against {num(fixed('wait').mae.persistence, 2)} weeks): it never saw a calm year. Both results are in the model card. It is still a watch list, not a promise.
      </Callout>
      <WatchLists ew={ew} limit={limit} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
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
