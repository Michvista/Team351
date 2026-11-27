'use client'
import { useState } from 'react'
import { BedIcon, LeafIcon, PeopleIcon, ExternalIcon } from '@/components/icons'
import { Badge } from '@/components/icons'
import { Callout } from '@/components/ui/Callout'
import { ChartFrame, SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { Formula } from '@/components/ui/Formula'
import { Slider } from '@/components/ui/Slider'
import { Term } from '@/components/ui/Term'
import { big, num, share } from '@/lib/format'
import type { WasteData } from '@/lib/types'
import { atOccupancy, factorFor } from '@/lib/waste'

const FOOT_UNIT: Record<string, { div: number; unit: string }> = {
  carbon_kg: { div: 1000, unit: 't CO2e' }, waste_kg: { div: 1000, unit: 't' }, energy_kwh: { div: 1000, unit: 'MWh' }, water_l: { div: 1000, unit: 'm³' },
}

export function WasteView({ w }: { w: WasteData }) {
  const [iso, setIso] = useState('GBR')
  const [occ, setOcc] = useState(w.occupancy_default)
  const c = w.countries.find((x) => x.iso3 === iso)!
  const v = atOccupancy(c, occ, w.occupancy_default)
  const peer = w.peer_benchmarks.find((p) => p.income_group === c.income_group)!
  const steps = [
    { label: 'All occupied bed days', value: v.totalBedDays, color: '#B2C0C3', offset: 0 },
    { label: 'From avoidable readmissions', value: v.readmissionBedDays, color: '#D9573B', offset: v.totalBedDays - v.avoidable },
    { label: 'From stays longer than peers', value: v.excessStayBedDays, color: '#C98321', offset: v.totalBedDays - v.excessStayBedDays },
    { label: 'Avoidable bed days', value: v.avoidable, color: '#A3412C', offset: v.totalBedDays - v.avoidable },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6 shadow-card md:flex-row md:items-end md:justify-between">
        <div className="md:w-72">
          <label htmlFor="waste-country" className="eyebrow">System</label>
          <select id="waste-country" value={iso} onChange={(e) => setIso(e.target.value)} className="mt-2 h-11 w-full rounded-control border border-line bg-surface px-3 text-body">
            {[...w.countries].sort((a, b) => a.name.localeCompare(b.name)).map((x) => <option key={x.iso3} value={x.iso3}>{x.name}</option>)}
          </select>
        </div>
        <div className="md:w-80">
          <Slider label="Bed occupancy (assumption)" value={occ} min={0.7} max={0.95} step={0.01} onChange={setOcc} format={(x) => `${num(x * 100)}%`} hint="Not in the dataset. Changes admissions and bed days, not beds freed." />
        </div>
      </div>

      {c.flag ? <Callout tone="amber" title={`${c.name}: read with care`}>{c.flag}</Callout> : null}

      <ChartFrame
        title={`How many of ${c.name}'s bed days could be freed?`}
        subtitle={`${w.year}. Bed days against the best quarter of ${c.income_group.toLowerCase()} regions: readmissions ${num(peer.readmission_p25, 1)}%, stay ${num(peer.los_p25, 2)} days.`}
        note={
          <Formula>
            <p>Beds = beds per 1,000 &times; population in thousands. Admissions = beds &times; 365 &times; occupancy &divide; length of stay.</p>
            <p>Avoidable readmissions = admissions &times; (readmission % minus the income group&apos;s 25th percentile, floored at zero). Readmission bed days = avoidable readmissions &times; length of stay.</p>
            <p>Excess stay bed days = admissions &times; (length of stay minus the income group&apos;s 25th percentile, floored at zero).</p>
            <p>Worked for {c.name}: {big(c.beds)} beds, {big(c.admissions * occ / w.occupancy_default)} admissions, {big(v.readmissionBedDays)} + {big(v.excessStayBedDays)} = {big(v.avoidable)} avoidable bed days.</p>
          </Formula>
        }
      >
        <ul className="space-y-4">
          {steps.map((s) => (
            <li key={s.label} className="grid gap-1 sm:grid-cols-[220px_1fr_120px] sm:items-center sm:gap-4">
              <span className="text-small text-ink-500">{s.label}</span>
              <span className="relative block h-6 rounded-[4px] bg-sunken" aria-hidden>
                <span className="absolute inset-y-0 rounded-[4px]" style={{ left: `${(s.offset / v.totalBedDays) * 100}%`, width: `${Math.max(0.4, (s.value / v.totalBedDays) * 100)}%`, background: s.color }} />
              </span>
              <span className="font-mono text-small tnum sm:text-right">{big(s.value)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-small text-slate-700">{share(v.avoidable / v.totalBedDays, 1)} of bed days are avoidable against peers.</p>
      </ChartFrame>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-card border border-line bg-surface p-6 shadow-card">
          <div className="flex items-center gap-3"><Badge tone="teal"><BedIcon size={18} /></Badge><p className="eyebrow">Beds freed</p></div>
          <p className="mt-4 font-mono text-kpi tnum">{big(v.bedsFreed)}</p>
          <p className="mt-2 text-small text-slate-500">beds&apos; worth of capacity, without buying one. <Term tech="Bed day" explain="One bed used for one day.">Bed days</Term> &divide; (365 &times; {num(occ * 100)}%).</p>
        </div>
        <div className="rounded-card border border-line bg-surface p-6 shadow-card">
          <div className="flex items-center gap-3"><Badge tone="teal"><PeopleIcon size={18} /></Badge><p className="eyebrow">Patients who could be treated</p></div>
          <p className="mt-4 font-mono text-kpi tnum">{big(v.patients)}</p>
          <p className="mt-2 text-small text-slate-500">more stays a year at the peer length of stay ({num(c.peer_los, 2)} days). Avoidable bed days &divide; peer stay.</p>
        </div>
      </div>

      <section>
        <h2 className="flex items-center gap-2 font-display text-h2"><LeafIcon size={22} className="text-sage-500" /> The footprint of those bed days</h2>
        <p className="mt-2 max-w-2xl text-small text-slate-500">Each avoidable bed day still uses energy and water and produces waste and carbon. Factors are per occupied bed day, from published studies.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {w.factors.map((f) => {
            const val = factorFor(f, c.income_group)
            const u = FOOT_UNIT[f.key]
            return (
              <article key={f.key} className="flex flex-col rounded-card border border-line bg-surface p-6 shadow-card">
                <p className="eyebrow">{f.label}</p>
                <p className="mt-3 font-mono text-[28px] leading-tight tnum">{big((v.avoidable * val) / u.div)}</p>
                <p className="mt-1 text-small text-slate-500">{u.unit} a year</p>
                <div className="mt-auto pt-4">
                  <Formula label="Factor and source">
                    <p>{num(val, val < 10 ? 1 : 0)} {f.unit}{f.value_lower_income != null ? ` (${num(f.value, 1)} high income, ${num(f.value_lower_income, 1)} elsewhere)` : ''} &times; {big(v.avoidable)} bed days.</p>
                    {f.sources.map((s) => (
                      <p key={s.url}><a className="link inline-flex items-center gap-1" href={s.url} target="_blank" rel="noreferrer">{s.name}, {s.year} <ExternalIcon size={12} /></a><br /><span className="text-slate-500">{s.note}</span></p>
                    ))}
                  </Formula>
                </div>
              </article>
            )
          })}
        </div>
        <p className="mt-4 text-foot italic text-muted">{SYNTHETIC_NOTICE} Footprint factors are published averages applied to simulated bed days.</p>
      </section>
    </div>
  )
}
