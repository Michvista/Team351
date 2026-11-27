import { Callout } from '@/components/ui/Callout'
import { ChartFrame } from '@/components/ui/ChartFrame'
import { Formula } from '@/components/ui/Formula'
import { Term } from '@/components/ui/Term'
import { num, signed } from '@/lib/format'
import type { EarlyWarningData } from '@/lib/types'

export function EarlyWarning({ ew }: { ew: EarlyWarningData }) {
  const mc = ew.model_card
  const beats = mc.wait.beats_persistence || mc.ed.beats_persistence
  const top = ew.regions.slice(0, 12)
  return (
    <div className="space-y-6">
      {!beats ? (
        <Callout tone="coral" title="The model did not beat the simple baseline">
          On the 2023 and 2024 test years, &ldquo;next year equals this year&rdquo; missed waits by {num(mc.wait.mae.persistence, 2)} weeks on average; the early warning model missed by {num(mc.wait.mae.boosted, 2)}.
          Every training year was a shock year, so the model learned how systems behave when they are getting worse, then met two years of recovery.
          Read the list below as a watch list of where the strain signals point, not as a forecast.
        </Callout>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <ChartFrame title="Which regions do the strain signals point to for 2025?" subtitle="Top 12 of 212 regions, ranked by projected rise in wait and fall in ED together.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-small">
              <thead className="bg-ink-500 text-left text-white">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">#</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Region</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Wait 2024 to 2025</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">ED 2024 to 2025</th>
                  <th scope="col" className="px-3 py-2 font-semibold"><Term tech="SHAP values" explain="How much each input pushed this forecast towards trouble.">Main signals</Term></th>
                </tr>
              </thead>
              <tbody>
                {top.map((r, i) => (
                  <tr key={r.id} className={i % 2 ? 'bg-paper' : ''}>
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
        <section className="rounded-card border border-line bg-surface p-6 shadow-card">
          <p className="eyebrow">Model card</p>
          <h3 className="mt-2 text-h3">Average error on held out years</h3>
          <p className="mt-1 text-small text-slate-500">{mc.validation}</p>
          <table className="mt-4 w-full text-small">
            <thead><tr className="border-b border-line text-left text-slate-500"><th className="py-2 font-medium">Model</th><th className="py-2 text-right font-medium">Wait, weeks</th><th className="py-2 text-right font-medium">ED, points</th></tr></thead>
            <tbody className="font-mono tnum">
              {([['Next year equals this year', 'persistence'], ['Linear model', 'linear'], [<Term key="g" tech="Gradient boosting" explain="Many small decision trees, each correcting the last.">Early warning model</Term>, 'boosted']] as const).map(([label, k]) => (
                <tr key={k} className="border-b border-line last:border-0">
                  <td className="py-2 font-sans">{label}</td>
                  <td className={`py-2 text-right ${mc.wait.best === k ? 'font-semibold text-sage-700' : ''}`}>{num(mc.wait.mae[k as 'persistence'], 2)}</td>
                  <td className={`py-2 text-right ${mc.ed.best === k ? 'font-semibold text-sage-700' : ''}`}>{num(mc.ed.mae[k as 'persistence'], 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-foot text-slate-500">Lowest error in each column in green. Train rows {mc.wait.train_rows}, test rows {mc.wait.test_rows}. Seed {mc.seed}.</p>
          <h3 className="mt-6 text-h3">What drives the forecasts</h3>
          <ul className="mt-3 space-y-2">
            {ew.importance.wait.slice(0, 5).map((f) => {
              const max = ew.importance.wait[0].value
              return (
                <li key={f.feature} className="text-small">
                  <div className="flex justify-between"><span>{f.feature}</span><span className="font-mono tnum text-slate-500">{signed(f.value, 2)} wk</span></div>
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
