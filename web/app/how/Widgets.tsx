'use client'
import { AnimatePresence, motion } from 'framer-motion'
import { scaleLinear } from 'd3-scale'
import { useMemo, useState } from 'react'
import { RecoveredIcon, RiskIcon } from '@/components/icons'
import { AnimatedNumber } from '@/components/motion/AnimatedNumber'
import { Segmented } from '@/components/ui/Segmented'
import { Slider } from '@/components/ui/Slider'
import { StatusChip } from '@/components/ui/StatusChip'
import { big, num, share, signed } from '@/lib/format'
import type {
  ArchetypesData, EarlyWarningData, FrontierCountry, LedgerCountry, LoadData, ModelChecks, WasteCountry, WasteData,
} from '@/lib/types'
import { atOccupancy } from '@/lib/waste'

/* Shared bits */

function CountryPick({ value, onChange, options, id }: { value: string; onChange: (v: string) => void; options: { iso3: string; name: string }[]; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="text-small font-medium text-ink-500">Country</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 h-10 w-full rounded-control border border-line bg-surface px-3 text-small">
        {[...options].sort((a, b) => a.name.localeCompare(b.name)).map((o) => <option key={o.iso3} value={o.iso3}>{o.name}</option>)}
      </select>
    </div>
  )
}

function Step({ n, label, value, note }: { n: number; label: string; value: React.ReactNode; note?: string }) {
  return (
    <li className="grid grid-cols-[24px_1fr_auto] items-baseline gap-3 border-b border-line py-2 text-small last:border-0">
      <span className="font-mono text-foot text-slate-500">{n}</span>
      <span className="text-slate-700">{label}{note ? <span className="block text-foot text-slate-500">{note}</span> : null}</span>
      <span className="text-right font-mono tnum text-ink-500">{value}</span>
    </li>
  )
}

const Panel = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-card border border-line bg-surface p-5">{children}</div>
)

/* M1: the resilience triangle for any country */

export function M1Widget({ countries, quarters }: { countries: LedgerCountry[]; quarters: string[] }) {
  const [iso, setIso] = useState('GBR')
  const [metric, setMetric] = useState<'wait' | 'ed'>('wait')
  const c = countries.find((x) => x.iso3 === iso)!
  const t = c[metric]
  const unit = metric === 'wait' ? 'weeks' : 'points'
  const W = 320, H = 120
  const x = scaleLinear().domain([0, t.series.length - 1]).range([4, W - 4])
  const vals = t.series.concat(t.baseline)
  const y = scaleLinear().domain([Math.min(...vals), Math.max(...vals)]).range([H - 6, 6])
  const line = t.series.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')
  const area = t.series.map((v, i) => {
    const worse = (metric === 'ed' ? -1 : 1) * (v - t.baseline) > 0 && i >= 9
    return `${i ? 'L' : 'M'}${x(i)},${worse ? y(v) : y(t.baseline)}`
  }).join('') + `L${x(t.series.length - 1)},${y(t.baseline)}L${x(0)},${y(t.baseline)}Z`
  return (
    <Panel>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <CountryPick id="m1-c" value={iso} onChange={setIso} options={countries} />
        <Segmented label="Metric" value={metric} onChange={setMetric} options={[{ value: 'wait', label: 'Waits' }, { value: 'ed', label: 'ED' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-auto w-full" role="img" aria-label={`${c.name} ${metric} series against its baseline`}>
        <motion.path d={area} fill="#EBA899" initial={false} animate={{ d: area }} transition={{ duration: 0.5 }} />
        <line x1={4} x2={W - 4} y1={y(t.baseline)} y2={y(t.baseline)} stroke="#1F6F78" strokeWidth={1.2} />
        <motion.path d={line} fill="none" stroke="#0E3B43" strokeWidth={2} initial={false} animate={{ d: line }} transition={{ duration: 0.5 }} />
      </svg>
      <ol className="mt-3">
        <Step n={1} label="Baseline, 2018 Q1 to 2019 Q4" value={<AnimatedNumber value={t.baseline} format={(v) => num(v, 1)} />} />
        <Step n={2} label={`Depth: the worst gap, ${quarters[t.trough]}`} value={<><AnimatedNumber value={t.depth} format={(v) => num(v, 1)} /> {unit}</>} />
        <Step n={3} label="Lost capacity: positive gaps added up" value={<AnimatedNumber value={t.area} format={(v) => num(v, 0)} />} note={metric === 'wait' ? 'week quarters' : 'point quarters'} />
        <Step n={4} label="Still present: 2024 gap divided by depth" value={<AnimatedNumber value={t.unrecovered} format={(v) => share(v)} />} />
      </ol>
      <div className="mt-3 flex items-center gap-3 text-small"><StatusChip status={t.status} /><span className="text-slate-700">{share(Math.max(0, t.unrecovered))} of a {num(t.depth, 1)} {unit} shock is left.</span></div>
    </Panel>
  )
}

/* M3: a country's five strains, multiplied by the weights */

export function M3Widget({ load }: { load: LoadData }) {
  const [iso, setIso] = useState('GBR')
  const c = load.countries.find((x) => x.iso3 === iso)!
  const rank = load.countries.findIndex((x) => x.iso3 === iso) + 1
  const label = Object.fromEntries(load.components.map((k) => [k.key, k.label]))
  return (
    <Panel>
      <CountryPick id="m3-c" value={iso} onChange={setIso} options={load.countries} />
      <ol className="mt-4">
        {load.components.map((k, i) => (
          <Step key={k.key} n={i + 1} label={`${label[k.key]} strain`} note="(value minus baseline) / baseline, times 0.2"
            value={<><AnimatedNumber value={c.now[k.key]} format={(v) => signed(v * 100, 1)} />% &times; 0.2</>} />
        ))}
      </ol>
      <p className="mt-3 flex items-baseline justify-between text-small">
        <span className="text-slate-700">2024 load, rank {rank} of 32</span>
        <AnimatedNumber value={c.load} format={(v) => num(v, 3)} className="font-mono text-h3 tnum text-ink-500" />
      </p>
    </Panel>
  )
}

/* M4: efficiency score, peers and slack */

export function M4Widget({ countries }: { countries: FrontierCountry[] }) {
  const [iso, setIso] = useState('GBR')
  const c = countries.find((x) => x.iso3 === iso)!
  const byIso = Object.fromEntries(countries.map((x) => [x.iso3, x.name]))
  const unit: Record<string, (v: number) => string> = {
    health_spend_per_capita_usd: (v) => `${num(v)} USD per person`, doctors_per_1000: (v) => `${num(v, 2)} doctors per 1,000`,
    nurses_per_1000: (v) => `${num(v, 2)} nurses per 1,000`, beds_per_1000: (v) => `${num(v, 2)} beds per 1,000`,
  }
  return (
    <Panel>
      <CountryPick id="m4-c" value={iso} onChange={setIso} options={countries} />
      <div className="mt-4 flex items-baseline gap-4">
        <AnimatedNumber value={c.score} format={(v) => num(v, 2)} className="font-mono text-kpi tnum text-ink-500" />
        <span className="text-small text-slate-700">{c.score >= 0.999 ? 'On the frontier.' : `Same results were possible with ${share(1 - c.score)} less of every input.`}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-sunken"><motion.div className="h-2 rounded-full bg-teal-500" initial={false} animate={{ width: `${c.score * 100}%` }} /></div>
      <p className="mt-4 text-small text-slate-700">{c.peers.length ? <>Benchmarked against a mix of {c.peers.map((p) => byIso[p]).join(', ')}.</> : 'No mix of other systems matches its results with less.'}</p>
      {c.score < 0.999 ? (
        <ul className="mt-3 space-y-1 text-small">
          {Object.entries(c.slack).filter(([, v]) => v > 0.005).map(([k, v]) => (
            <li key={k} className="flex justify-between gap-3 border-b border-line py-1 last:border-0"><span className="text-slate-700">Could go</span><span className="font-mono tnum">{unit[k](v)}</span></li>
          ))}
        </ul>
      ) : null}
      <p className="mt-3 text-foot text-slate-500">Against income peers only, it scores {num(c.score_within, 2)}.</p>
    </Panel>
  )
}

/* M5: the waste ledger worked step by step for one country */

export function M5Widget({ w }: { w: WasteData }) {
  const [iso, setIso] = useState('GBR')
  const [occ, setOcc] = useState(w.occupancy_default)
  const c = w.countries.find((x) => x.iso3 === iso) as WasteCountry
  const v = atOccupancy(c, occ, w.occupancy_default)
  const carbon = w.factors.find((f) => f.key === 'carbon_kg')!
  const cf = c.income_group === 'High income' ? carbon.value : (carbon.value_lower_income ?? carbon.value)
  return (
    <Panel>
      <div className="grid gap-4 sm:grid-cols-2">
        <CountryPick id="m5-c" value={iso} onChange={setIso} options={w.countries} />
        <Slider label="Occupancy (assumption)" value={occ} min={0.7} max={0.95} step={0.01} onChange={setOcc} format={(x) => `${num(x * 100)}%`} />
      </div>
      <ol className="mt-4">
        <Step n={1} label="Beds: beds per 1,000 times population in thousands" value={<AnimatedNumber value={c.beds} format={big} />} />
        <Step n={2} label={`Admissions: beds x 365 x ${num(occ * 100)}% / stay`} value={<AnimatedNumber value={c.admissions * (occ / w.occupancy_default)} format={big} />} />
        <Step n={3} label="Bed days from avoidable readmissions" note="readmission % above the income group's best quarter" value={<AnimatedNumber value={v.readmissionBedDays} format={big} />} />
        <Step n={4} label="Bed days from stays longer than peers" value={<AnimatedNumber value={v.excessStayBedDays} format={big} />} />
        <Step n={5} label={`Beds freed: bed days / (365 x ${num(occ * 100)}%)`} value={<AnimatedNumber value={v.bedsFreed} format={big} />} />
        <Step n={6} label={`Carbon: bed days x ${num(cf, 1)} kg CO2e`} value={<><AnimatedNumber value={(v.avoidable * cf) / 1000} format={big} /> t</>} />
      </ol>
      {c.flag ? <p className="mt-2 text-foot text-amber-700">{c.flag}</p> : null}
    </Panel>
  )
}

/* M6: is the model any good? Predicted against actual on held out 2024, plus its checks */

export function M6Widget({ ew }: { ew: EarlyWarningData }) {
  const [target, setTarget] = useState<'wait' | 'ed'>('wait')
  const [who, setWho] = useState<'model' | 'persistence'>('model')
  const [region, setRegion] = useState(ew.regions[0].id)
  const card = ew.model_card[target]
  const pts = card.holdout_2024
  const all = pts.flatMap((p) => [p.actual, p.model, p.persistence])
  const lo = Math.floor(Math.min(...all)), hi = Math.ceil(Math.max(...all))
  const S = 260, x = scaleLinear().domain([lo, hi]).range([28, S - 8]), y = scaleLinear().domain([lo, hi]).range([S - 24, 8])
  const mae = useMemo(() => pts.reduce((s, p) => s + Math.abs(p[who] - p.actual), 0) / pts.length, [pts, who])
  const r = ew.regions.find((x) => x.id === region)!
  const checks: ModelChecks = ew.checks[target]
  const items = [
    [checks.no_overlap, `Trained on target years ${checks.train_target_years.join(', ')}; tested on ${checks.test_target_years.join(' and ')}, which it never saw`],
    [card.beats_persistence, card.beats_persistence ? `Beats "next year equals this year" by ${num(card.improvement_vs_persistence * 100, 0)}% on 2024` : 'Does not beat "next year equals this year", and the app says so'],
    [checks.shap_additivity_max_error < 1e-6, `SHAP values add up to each predicted change (largest error ${num(checks.shap_additivity_max_error, 6)})`],
    [checks.deterministic, 'Refitting with the same seed gives the same forecasts'],
    [checks.forecasts_finite, 'All 212 forecasts are finite numbers'],
    [card.designs[1].beats_persistence, card.designs[1].beats_persistence ? 'Also beats it on the fixed 2023 and 2024 split' : 'Loses on the fixed split trained only on shock years, which we report too'],
  ] as const
  return (
    <Panel>
      <div className="flex flex-wrap gap-3">
        <Segmented label="Target" value={target} onChange={setTarget} options={[{ value: 'wait', label: 'Waits' }, { value: 'ed', label: 'ED' }]} />
        <Segmented label="Prediction" value={who} onChange={setWho} options={[{ value: 'model', label: 'Model' }, { value: 'persistence', label: 'Next year = this year' }]} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[220px_1fr] lg:grid-cols-1">
        <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[260px]" role="img" aria-label={`Predicted against actual 2024 ${target}, mean absolute error ${num(mae, 2)}`}>
          <line x1={x(lo)} y1={y(lo)} x2={x(hi)} y2={y(hi)} stroke="#1F6F78" strokeWidth={1} />
          {pts.map((p) => <motion.circle key={p.id} r={2.4} cx={x(p.actual)} initial={false} animate={{ cy: y(p[who]) }} transition={{ duration: 0.6 }} fill="#0E3B43" fillOpacity={0.45} />)}
          <text x={S / 2} y={S - 4} textAnchor="middle" fontSize={9} fill="#5B6770">Actual 2024</text>
          <text transform={`translate(9 ${S / 2}) rotate(-90)`} textAnchor="middle" fontSize={9} fill="#5B6770">Predicted</text>
        </svg>
        <div>
          <p className="text-small text-slate-500">Average miss on 212 held out regions, 2024</p>
          <p className="font-mono text-kpi tnum text-ink-500"><AnimatedNumber value={mae} format={(v) => num(v, 2)} /><span className="ml-1 text-h3 text-slate-500">{target === 'wait' ? 'wk' : 'pts'}</span></p>
          <p className="mt-1 text-foot text-slate-500">Dots on the teal line would be perfect predictions.</p>
          <ul className="mt-4 space-y-2 text-small">
            {items.map(([ok, text]) => (
              <li key={text} className="flex gap-2">{ok ? <RecoveredIcon size={16} className="mt-0.5 shrink-0 text-sage-500" /> : <RiskIcon size={16} className="mt-0.5 shrink-0 text-amber-700" />}<span className="text-slate-700">{text}</span></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <label htmlFor="m6-r" className="text-small font-medium text-ink-500">Look up a region&apos;s 2025 forecast</label>
        <select id="m6-r" value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 h-10 w-full rounded-control border border-line bg-surface px-3 text-small">
          {[...ew.regions].sort((a, b) => a.id.localeCompare(b.id)).map((x) => <option key={x.id} value={x.id}>{x.name} ({x.id}), watch list rank {x.rank}</option>)}
        </select>
        <p className="mt-3 text-small text-slate-700">Wait {num(r.wait_2024, 1)} to {num(r.wait_2025, 1)} weeks; ED {num(r.ed_2024, 1)}% to {num(r.ed_2025, 1)}%. {r.drivers.length ? <>Pushed towards trouble mainly by: {r.drivers.map((d) => d.feature.toLowerCase()).join(', ')}.</> : 'No input pushes it towards trouble.'}</p>
      </div>
    </Panel>
  )
}

/* M7: the archetypes, finally on screen */

const GROUP_COLOR = ['#D9563A', '#C58227', '#773B84', '#1295B4']

export function M7Widget({ arch, names }: { arch: ArchetypesData; names: Record<string, string> }) {
  const [sel, setSel] = useState(0)
  const g = arch.groups[sel]
  const feats = arch.features
  return (
    <Panel>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Archetypes">
        {arch.groups.map((x, i) => (
          <button key={x.id} role="tab" aria-selected={sel === i} type="button" onClick={() => setSel(i)}
            className={`flex h-9 items-center gap-2 rounded-control border px-3 text-small ${sel === i ? 'border-ink-500 bg-paper text-ink-500' : 'border-line text-slate-700 hover:text-ink-500'}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: GROUP_COLOR[i % 4] }} />{x.name} <span className="font-mono text-foot text-slate-500">{x.members.length}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={g.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
          <p className="mt-4 text-body font-medium text-ink-500">{g.prescription}</p>
          <p className="mt-2 flex flex-wrap gap-1.5">{g.members.map((m) => <a key={m} href={`/brief/${m.toLowerCase()}/`} className="rounded-chip bg-sunken px-2 py-0.5 text-small text-ink-500 hover:bg-teal-50">{names[m]}</a>)}</p>
          <p className="mt-4 text-small text-slate-500">Group profile against the average of all 32 (standard deviations)</p>
          <ul className="mt-2 space-y-2">
            {feats.map((f) => {
              const z = g.profile[f.key]
              const w = Math.min(50, Math.abs(z) * 20)
              return (
                <li key={f.key} className="grid grid-cols-[1fr_120px_44px] items-center gap-3 text-small">
                  <span className="text-slate-700">{f.label}</span>
                  <span className="relative block h-2 rounded-full bg-sunken">
                    <span className="absolute inset-y-[-3px] left-1/2 w-px bg-slate-300" />
                    <motion.span className="absolute inset-y-0 rounded-full" style={{ background: GROUP_COLOR[sel % 4] }} initial={false} animate={{ left: z >= 0 ? '50%' : `${50 - w}%`, width: `${w}%` }} />
                  </span>
                  <span className="text-right font-mono text-foot tnum">{signed(z, 1)}</span>
                </li>
              )
            })}
          </ul>
        </motion.div>
      </AnimatePresence>
      <p className="mt-4 text-foot text-slate-500">Silhouette score by number of groups: {Object.entries(arch.silhouette).map(([k, v]) => `k ${k}: ${num(v, 2)}`).join(', ')}. We use k = {arch.k}.</p>
    </Panel>
  )
}
