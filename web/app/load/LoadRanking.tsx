'use client'
import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { AnimatedNumber } from '@/components/motion/AnimatedNumber'
import { TimeScrubber } from '@/components/motion/TimeScrubber'
import { useTimeline } from '@/components/motion/useTimeline'
import { ChartFrame } from '@/components/ui/ChartFrame'
import { Formula } from '@/components/ui/Formula'
import { Segmented } from '@/components/ui/Segmented'
import { Slider } from '@/components/ui/Slider'
import { TierChip } from '@/components/ui/StatusChip'
import { Term } from '@/components/ui/Term'
import { Button } from '@/components/ui/Button'
import { num } from '@/lib/format'
import type { ComponentKey, Components, LoadData, Tier } from '@/lib/types'

// Order and steps validated with the dataviz palette checker (adjacent pairs, light surface).
const COLOR: Record<ComponentKey, string> = { ed: '#BE8540', burnout: '#2DB2C0', wait: '#D9563A', icu: '#823282', vacancy: '#7E903D' }
const KEYS: ComponentKey[] = ['ed', 'burnout', 'wait', 'icu', 'vacancy']
const YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024]

const score = (c: Components, w: Components) => KEYS.reduce((s, k) => s + c[k] * w[k], 0)

function quantile(sorted: number[], q: number) {
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function LoadRanking({ load }: { load: LoadData }) {
  const [w, setW] = useState<Components>(load.default_weights)
  const [view, setView] = useState<'year' | 'cumulative'>('year')
  const t = useTimeline(YEARS.length, { stepMs: 1100 })
  const year = YEARS[t.index]
  const labels = Object.fromEntries(load.components.map((c) => [c.key, c.label])) as Record<ComponentKey, string>

  const { rows, t1, t2 } = useMemo(() => {
    // Tiers are tertiles of the 2024 regional load under the current weights, as in the pipeline.
    const regional = load.regions.map((r) => score(r.now, w)).sort((a, b) => a - b)
    const t1 = quantile(regional, 1 / 3), t2 = quantile(regional, 2 / 3)
    const tier = (v: number): Tier => (v > t2 ? 'high' : v > t1 ? 'elevated' : 'contained')
    const partsOf = (c: LoadData['countries'][number]): Components => view === 'cumulative' ? c.cumulative : (c.yearly.find((r) => r.year === year) ?? c.now)
    const rows = load.countries.map((c) => ({ ...c, parts: partsOf(c), total: score(partsOf(c), w), tier: tier(score(c.now, w)) }))
      .sort((a, b) => b.total - a.total)
    return { rows, t1, t2 }
  }, [load, w, view, year])

  // Fixed scale across years so bars grow and shrink honestly during the replay.
  const allParts = view === 'cumulative' ? load.countries.map((c) => c.cumulative) : load.countries.flatMap((c) => c.yearly)
  const pos = Math.max(...allParts.map((p) => KEYS.reduce((s, k) => s + Math.max(0, p[k] * w[k]), 0)))
  const neg = Math.max(...allParts.map((p) => KEYS.reduce((s, k) => s + Math.max(0, -p[k] * w[k]), 0)))
  const span = pos + neg || 1
  const zero = (neg / span) * 100
  const isDefault = KEYS.every((k) => w[k] === load.default_weights[k])

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <ChartFrame
        title="Which systems carry the most strain against their own past?"
        subtitle={view === 'year' ? `${year} strain by component, population weighted across regions. Bars right of the line are worse than 2018 to 2019.` : 'Strain added up over 2020 to 2024, by component.'}
        actions={<Segmented label="Period" value={view} onChange={setView} options={[{ value: 'year', label: 'Year by year' }, { value: 'cumulative', label: '2020 to 2024 total' }]} />}
        note={
          <div className="space-y-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-foot text-slate-500">{KEYS.map((k) => <li key={k} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px]" style={{ background: COLOR[k] }} />{labels[k]}</li>)}</ul>
            <Formula>
              <p>Strain for each measure = (value minus the region&apos;s 2018 to 2019 baseline) divided by baseline. For ED it is (baseline minus value) divided by baseline, so a positive strain is always worse.</p>
              <p><Term tech="Allostatic load" explain="The wear and tear that builds up when stress never switches off.">Accumulated strain</Term> = sum of weight &times; strain. Country values are population weighted means of their regions. Tiers, shown for 2024 and the total, split the 212 regions into thirds by 2024 load: High above {num(t2, 3)}, Elevated above {num(t1, 3)}.</p>
              <p>Sensitivity: moving any default weight by 0.1 moves the top five by at most {load.sensitivity.max_rank_shift} places.</p>
            </Formula>
          </div>
        }
      >
        {view === 'year' ? <div className="mb-5 max-w-md"><TimeScrubber labels={YEARS.map(String)} index={t.index} playing={t.playing} onToggle={t.toggle} onSeek={t.seek} tickEvery={1} tickFormat={(l) => l} label="Press play to race the years" /></div> : null}
        <ol className="space-y-1.5">
          {rows.map((r, i) => {
            let right = zero, left = zero
            return (
              <motion.li layout="position" transition={{ type: 'spring', stiffness: 260, damping: 32 }} key={r.iso3} className="grid grid-cols-[24px_minmax(88px,140px)_1fr] items-center gap-2 sm:grid-cols-[28px_150px_1fr_96px_88px] sm:gap-3">
                <span className="font-mono text-foot tnum text-slate-500">{i + 1}</span>
                <a href={`/brief/${r.iso3.toLowerCase()}/`} className="truncate text-small text-ink-500 hover:underline">{r.name}</a>
                <span className="relative block h-4" role="img" aria-label={`${r.name}: load ${num(r.total, 3)}`}>
                  <span className="absolute inset-y-[-2px] w-px bg-slate-500" style={{ left: `${zero}%` }} />
                  {KEYS.map((k) => {
                    const v = r.parts[k] * w[k]
                    const width = (Math.abs(v) / span) * 100
                    const left0 = v >= 0 ? right : left - width
                    if (v >= 0) right += width; else left -= width
                    return <motion.span key={k} className="absolute inset-y-0" initial={false} animate={{ left: `${left0}%`, width: `${width}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} style={{ background: COLOR[k], opacity: v >= 0 ? 1 : 0.45 }} />
                  })}
                </span>
                <AnimatedNumber value={r.total} format={(v) => num(v, 3)} className="hidden text-right font-mono text-small tnum sm:block" />
                <span className="hidden sm:block">{view === 'cumulative' || year === 2024 ? <TierChip tier={r.tier} /> : null}</span>
              </motion.li>
            )
          })}
        </ol>
      </ChartFrame>
      <aside className="h-fit space-y-5 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-24">
        <div>
          <h3 className="text-h3">Weights</h3>
          <p className="mt-1 text-small text-slate-500">How much each strain counts. Ranks update as you move them.</p>
        </div>
        {KEYS.map((k) => (
          <Slider key={k} label={labels[k]} value={w[k]} min={0} max={1} step={0.05} onChange={(v) => setW((o) => ({ ...o, [k]: v }))} format={(v) => num(v, 2)} />
        ))}
        <Button variant="secondary" className="w-full justify-center" disabled={isDefault} onClick={() => setW(load.default_weights)}>Reset to 0.2 each</Button>
      </aside>
    </div>
  )
}
