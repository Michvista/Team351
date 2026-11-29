'use client'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { AnimatedNumber } from '@/components/motion/AnimatedNumber'
import { Callout } from '@/components/ui/Callout'
import { Gloss } from '@/components/ui/Gloss'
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
      <div className="flex flex-col gap-4 border-y border-line py-5 md:flex-row md:items-end md:justify-between">
        <div className="md:w-72">
          <label htmlFor="waste-country" className="text-small font-medium text-ink-500">System</label>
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
                <motion.span className="absolute inset-y-0 rounded-[4px]" style={{ background: s.color }} initial={false}
                  animate={{ left: `${(s.offset / v.totalBedDays) * 100}%`, width: `${Math.max(0.4, (s.value / v.totalBedDays) * 100)}%` }} transition={{ type: 'spring', stiffness: 180, damping: 26 }} />
              </span>
              <AnimatedNumber value={s.value} format={big} className="font-mono text-small tnum sm:text-right" />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-small text-slate-700">{share(v.avoidable / v.totalBedDays, 1)} of bed days are avoidable against peers.</p>
      </ChartFrame>

      <section className="grid gap-x-10 gap-y-4 border-y border-line py-5 sm:grid-cols-2">
        <p className="text-body text-slate-700">
          <AnimatedNumber value={v.bedsFreed} format={big} className="block font-mono text-[28px] leading-tight tnum text-ink-500" />
          beds&apos; worth of capacity, without buying one. <Term tech="Bed day" explain="One bed used for one day.">Bed days</Term> &divide; (365 &times; {num(occ * 100)}% occupancy).
        </p>
        <p className="text-body text-slate-700">
          <AnimatedNumber value={v.patients} format={big} className="block font-mono text-[28px] leading-tight tnum text-ink-500" />
          more hospital stays a year at the peer length of stay of {num(c.peer_los, 2)} days.
        </p>
      </section>

      <section>
        <h2 className="font-display text-h2">What those bed days cost the environment</h2>
        <p className="mt-1 text-small text-slate-700">This is the <Gloss k="sdg12">SDG 12</Gloss> question: getting more care from what is already paid for.</p>
        <p className="mt-2 max-w-2xl text-small text-slate-500">An avoidable bed day still uses energy and water and produces clinical waste and carbon. Factors are per occupied bed day, from published studies, applied to {c.name}&apos;s {big(v.avoidable)} avoidable bed days.</p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-small">
            <thead className="border-b-2 border-ink-500 text-left">
              <tr>
                <th scope="col" className="py-2 pr-4 font-semibold">Footprint</th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">A year</th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">Per bed day</th>
                <th scope="col" className="py-2 font-semibold">Source</th>
              </tr>
            </thead>
            <tbody>
              {w.factors.map((f) => {
                const val = factorFor(f, c.income_group)
                const u = FOOT_UNIT[f.key]
                return (
                  <tr key={f.key} className="border-b border-line align-top">
                    <th scope="row" className="py-3 pr-4 text-left font-medium">{f.label}</th>
                    <td className="whitespace-nowrap py-3 pr-4 text-right font-mono tnum"><AnimatedNumber value={(v.avoidable * val) / u.div} format={big} /> {u.unit}</td>
                    <td className="whitespace-nowrap py-3 pr-4 text-right font-mono tnum">{num(val, val < 10 ? 1 : 0)} {f.unit.replace(' per bed day', '')}</td>
                    <td className="py-3 text-slate-700">
                      {f.sources.map((src) => (
                        <span key={src.url} className="block"><a className="link" href={src.url} target="_blank" rel="noreferrer">{src.name}, {src.year}</a>. <span className="text-slate-500">{src.note}</span></span>
                      ))}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-foot italic text-muted">{SYNTHETIC_NOTICE} Footprint factors are published averages applied to simulated bed days.</p>
      </section>
    </div>
  )
}
