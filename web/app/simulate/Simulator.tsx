'use client'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { AnimatedNumber } from '@/components/motion/AnimatedNumber'
import { Callout } from '@/components/ui/Callout'
import { Gloss } from '@/components/ui/Gloss'
import { Formula } from '@/components/ui/Formula'
import { Slider } from '@/components/ui/Slider'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { big, num, signed } from '@/lib/format'
import { bedFootprint, effect, patientWeeks, type Range } from '@/lib/simulate'
import type { SimulatorData } from '@/lib/types'

export function Simulator({ sim }: { sim: SimulatorData }) {
  const [iso, setIso] = useState('GBR')
  const [vacancyCut, setVacancyCut] = useState(0)
  const [nurses, setNurses] = useState(0)
  const [beds, setBeds] = useState(0)
  const c = sim.countries.find((x) => x.iso3 === iso)!

  const retainWait = effect(sim, 'wait', { vacancy: -vacancyCut, nurses })
  const retainEd = effect(sim, 'ed', { vacancy: -vacancyCut, nurses })
  const buyWait = effect(sim, 'wait', { beds })
  const buyEd = effect(sim, 'ed', { beds })
  const fp = bedFootprint(sim, c, beds)
  const gate = sim.beds_gate
  const k = sim.coefficients

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-y border-line py-5 md:flex-row md:items-end">
        <div className="md:w-64">
          <label htmlFor="sim-country" className="text-small font-medium text-ink-500">System</label>
          <select id="sim-country" value={iso} onChange={(e) => setIso(e.target.value)}
            className="mt-2 h-11 w-full rounded-control border border-line bg-surface px-3 text-body text-ink-500">
            {sim.countries.map((x) => <option key={x.iso3} value={x.iso3}>{x.name}</option>)}
          </select>
        </div>
        <dl className="grid flex-1 grid-cols-2 gap-3 text-small sm:grid-cols-3 lg:grid-cols-6">
          {[
            ['Elective wait', `${num(c.wait, 1)} wk`], ['ED 4 hour', `${num(c.ed, 1)}%`],
            ['Vacancy rate', `${num(c.vacancy, 1)}%`], ['Nurses per 1,000', num(c.nurses, 2)],
            ['Beds per 1,000', num(c.beds, 2)], ['Admissions a year', big(c.admissions)],
          ].map(([a, b]) => (
            <div key={a}><dt className="text-foot text-slate-500">{a}</dt><dd className="mt-0.5 font-mono tnum">{b}</dd></div>
          ))}
        </dl>
      </div>
      <p className="-mt-4 text-foot text-slate-500">2024 values, population weighted across the system&apos;s regions.</p>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-line">
        <article className="lg:pr-10">
          <header>
            <p className="text-small font-medium text-teal-500">Retain</p>
            <h2 className="font-display text-h2">Refill posts and keep nurses</h2>
          </header>
          <div className="mt-5 grid gap-6 rounded-card border border-line bg-surface p-4 sm:grid-cols-2">
            <Slider label="Refill vacant posts" value={vacancyCut} min={0} max={Math.max(1, Math.floor(c.vacancy))} step={0.5} onChange={setVacancyCut}
              format={(v) => `${num(v, 1)} points`} hint={`Percentage points off the vacancy rate: ${num(c.vacancy, 1)}% to ${num(c.vacancy - vacancyCut, 1)}%`} />
            <Slider label="Add nurses" value={nurses} min={0} max={3} step={0.1} onChange={setNurses}
              format={(v) => `+${num(v, 1)}`} hint="Per 1,000 people" />
          </div>
          <Outcome label="Elective wait" now={c.wait} r={retainWait} unit="weeks" betterDown scale={[0, Math.max(20, c.wait * 1.4)]} />
          <Outcome label="ED within 4 hours" now={c.ed} r={retainEd} unit="points" scale={[40, 100]} />
          <Fact label="Patient weeks of waiting given back a year" value={big(patientWeeks(c, retainWait.mid))} />
          <Fact label="New material footprint" value="None" note="Retained staff need no new beds, equipment or building." />
          <div className="mt-5"><Formula label="How this is calculated">
            <p>Change in wait = {num(k.wait.vacancy_rate_pct.coef, 3)} &times; change in vacancy + ({num(k.wait.nurses_per_1000.coef, 3)}) &times; change in nurses per 1,000.</p>
            <p>Change in ED = ({num(k.ed.vacancy_rate_pct.coef, 3)}) &times; change in vacancy + {num(k.ed.nurses_per_1000.coef, 3)} &times; change in nurses per 1,000.</p>
            <p>Coefficients come from the fixed effects models on The Loop page. The range uses the ends of each 90% interval. Patient weeks = change in wait &times; admissions a year.</p>
          </Formula></div>
        </article>

        <article className="lg:pl-10">
          <header>
            <p className="text-small font-medium text-amber-700">Buy</p>
            <h2 className="font-display text-h2">Add hospital beds</h2>
          </header>
          <div className="mt-5 rounded-card border border-line bg-surface p-4">
            <Slider label="Add beds" value={beds} min={0} max={2} step={0.1} onChange={setBeds}
              format={(v) => `+${num(v, 1)}`} hint={`Per 1,000 people: ${big(beds * c.population_thousands)} new beds`} />
          </div>
          {gate.wait_benefit
            ? <Outcome label="Elective wait" now={c.wait} r={buyWait} unit="weeks" betterDown scale={[0, Math.max(20, c.wait * 1.4)]} />
            : <NoBenefit label="Elective wait" />}
          <Outcome label="ED within 4 hours" now={c.ed} r={buyEd} unit="points" scale={[40, 100]} />
          <p className="mt-2 text-foot text-slate-500">In this data, extra beds show no link with shorter waits, and only a weak, uncertain link with ED times (<Gloss k="p">p</Gloss> = {num(k.ed.beds_per_1000.p, 2)}). Treat this projection as uncertain.</p>
          <Fact label="Patient weeks of waiting given back a year" value={gate.wait_benefit ? big(patientWeeks(c, buyWait.mid)) : 'None measurable'} />
          <div className="mt-5 border-t border-line pt-5">
            <p className="text-small font-medium text-ink-500">New footprint a year at {num(sim.occupancy * 100)}% occupancy</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
              {[
                ['Carbon', `${big(fp.carbonKg / 1000)} t CO2e`], ['Clinical waste', `${big(fp.wasteKg / 1000)} t`],
                ['Energy', `${big(fp.energyKwh / 1000)} MWh`], ['Water', `${big(fp.waterL / 1000)} m³`],
              ].map(([a, b]) => (
                <div key={a} className="border-t border-line pt-2"><dt className="text-foot text-slate-500">{a}</dt><dd className="font-mono text-small tnum">{beds === 0 ? '0' : b}</dd></div>
              ))}
            </dl>
          </div>
          <div className="mt-5"><Formula label="How this is calculated">
            <p>Change in ED = {num(k.ed.beds_per_1000.coef, 3)} &times; change in beds per 1,000 (90% range {num(k.ed.beds_per_1000.lo, 3)} to {num(k.ed.beds_per_1000.hi, 3)}).</p>
            <p>{gate.note}</p>
            <p>Footprint = new beds &times; 365 &times; occupancy &times; factor per bed day. Factors and their sources are on the Hidden Waste page.</p>
          </Formula></div>
        </article>
      </div>
      <Callout tone="amber" title="What this can and cannot tell you">
        These are associations inside simulated regions over 2018 to 2024, not a forecast of what one policy would do. Large moves go beyond what any region did, so the ranges widen as the sliders move.
      </Callout>
      <p className="text-foot italic text-muted">{SYNTHETIC_NOTICE}</p>
    </div>
  )
}

function Outcome({ label, now, r, unit, betterDown = false, scale }: { label: string; now: number; r: Range; unit: string; betterDown?: boolean; scale: [number, number] }) {
  const good = betterDown ? r.mid < 0 : r.mid > 0
  const zero = r.mid === 0
  const u = unit === 'weeks' ? ' wk' : unit === 'points' ? '%' : ''
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - scale[0]) / (scale[1] - scale[0])) * 100))}%`
  const spring = { type: 'spring' as const, stiffness: 200, damping: 28 }
  return (
    <div className="mt-5 border-t border-line pt-5">
      <p className="text-small text-slate-500">{label}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <span className="font-mono text-kpi tnum text-ink-500"><AnimatedNumber value={now + r.mid} format={(v) => num(v, 1)} /><span className="text-h3 text-slate-500">{u}</span></span>
        <span className={`font-mono text-small tnum ${zero ? 'text-slate-500' : good ? 'text-sage-700' : 'text-coral-700'}`}>
          {zero ? 'no change' : <><AnimatedNumber value={r.mid} format={(v) => signed(v, 2)} /> {unit}</>}
        </span>
      </div>
      {/* Track: today's value as a tick, the projection as a dot, the likely range as a band. */}
      <div className="relative mt-4 h-6" aria-hidden>
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-sunken" />
        <motion.div className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full" style={{ background: 'rgba(14,59,67,0.16)' }} initial={false}
          animate={{ left: pos(now + r.lo), width: `calc(${pos(now + r.hi)} - ${pos(now + r.lo)})` }} transition={spring} />
        <div className="absolute top-0 h-6 w-0.5 bg-slate-500" style={{ left: pos(now) }} />
        <motion.div className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${zero ? 'bg-slate-500' : good ? 'bg-sage-500' : 'bg-coral-500'}`}
          initial={false} animate={{ left: pos(now + r.mid) }} transition={spring} />
      </div>
      <p className="mt-1 text-foot text-slate-500">
        Line: today, {num(now, 1)}{u}. {zero ? 'Move a slider to see a projection and its likely range.' : <>Dot: projection. Band: likely range {signed(r.lo, 2)} to {signed(r.hi, 2)} {unit}.</>}
      </p>
    </div>
  )
}

function NoBenefit({ label }: { label: string }) {
  return (
    <div className="mt-5 border-t border-line pt-5">
      <p className="text-small text-slate-500">{label}</p>
      <p className="mt-1 font-display text-h2 text-ink-500">No measurable benefit in this data</p>
      <p className="mt-1 text-foot text-slate-500">Regions that added beds did not see shorter waits.</p>
    </div>
  )
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-line pt-5">
      <div><p className="text-small text-slate-500">{label}</p>{note ? <p className="text-foot text-slate-500">{note}</p> : null}</div>
      <p className="font-mono text-h3 tnum text-ink-500">{value}</p>
    </div>
  )
}
