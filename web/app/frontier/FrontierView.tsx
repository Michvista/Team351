'use client'
import { useMemo, useState } from 'react'
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts'
import { INCOME_COLOR, INCOME_ORDER, axis, grid } from '@/components/charts/theme'
import { TipBox } from '@/components/charts/Tip'
import { ChartFrame } from '@/components/ui/ChartFrame'
import { Formula } from '@/components/ui/Formula'
import { Segmented } from '@/components/ui/Segmented'
import { Term } from '@/components/ui/Term'
import { cn } from '@/lib/cn'
import { num } from '@/lib/format'
import type { FrontierData, InputKey } from '@/lib/types'

const UNIT: Record<InputKey, (v: number) => string> = {
  health_spend_per_capita_usd: (v) => `${num(v)} USD per person`,
  doctors_per_1000: (v) => `${num(v, 2)} doctors per 1,000`,
  nurses_per_1000: (v) => `${num(v, 2)} nurses per 1,000`,
  beds_per_1000: (v) => `${num(v, 2)} beds per 1,000`,
}

export function FrontierView({ f }: { f: FrontierData }) {
  const [mode, setMode] = useState<'global' | 'within'>('global')
  const [groups, setGroups] = useState<string[]>([...INCOME_ORDER])
  const scoreOf = (c: FrontierData['countries'][number]) => (mode === 'global' ? c.score : c.score_within)
  const shown = f.countries.filter((c) => groups.includes(c.income_group))
  const lines = mode === 'global' ? [{ g: 'all', pts: f.frontier_global, color: '#0E3B43' }] : INCOME_ORDER.filter((g) => groups.includes(g)).map((g) => ({ g, pts: f.frontier_within[g], color: INCOME_COLOR[g] }))
  const ranked = useMemo(() => [...shown].sort((a, b) => scoreOf(a) - scoreOf(b)), [shown, mode]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-8">
      <ChartFrame
        title="Who gets the most care for what they spend?"
        subtitle={`${f.year}. Spend per person (log scale) against a combined care score: ED 4 hour %, speed of elective treatment and staying out of hospital, each scaled to the best system.`}
        actions={<Segmented label="Compare against" value={mode} onChange={setMode} options={[{ value: 'global', label: 'All systems' }, { value: 'within', label: 'Income peers' }]} />}
        note={
          <div className="space-y-3">
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Income groups shown</legend>
              {INCOME_ORDER.map((g) => {
                const on = groups.includes(g)
                return (
                  <button key={g} type="button" aria-pressed={on} onClick={() => setGroups((s) => (on ? (s.length > 1 ? s.filter((x) => x !== g) : s) : [...s, g]))}
                    className={cn('flex h-9 items-center gap-2 rounded-full border px-3 text-small', on ? 'border-ink-200 bg-surface text-ink-500' : 'border-line bg-sunken text-slate-500')}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? INCOME_COLOR[g] : '#CBCED1' }} />{g}
                  </button>
                )
              })}
            </fieldset>
            <Formula>
              <p><Term tech="Data Envelopment Analysis" explain="A linear programme that finds, for each system, the smallest share of its inputs a mix of other systems would need to match its results.">Efficiency score</Term>: input oriented, variable returns to scale. Inputs are spend per person, doctors, nurses and beds per 1,000. The output is the care score on the vertical axis.</p>
              <p>A score of 0.8 means the same results were possible with 20% fewer of every input. <Term tech="Input slack" explain="Inputs above what the frontier needs for the same results.">Resources sitting above need</Term> add any further excess in a single input.</p>
              <p>With three separate outputs, {f.efficient_global_three_outputs} of 32 systems scored 1, because any system best on one ratio sits on the frontier. One combined output separates them: {f.efficient_global} score 1 against all systems, {f.efficient_within} against income peers. Dropping any one input leaves the scores correlated at r = {f.robustness.map((r) => num(r.r, 2)).join(', ')}.</p>
            </Formula>
          </div>
        }
      >
        <div className="h-[380px] w-full">
          <ResponsiveContainer>
            <ComposedChart margin={{ top: 8, right: 16, bottom: 16, left: -4 }}>
              <CartesianGrid {...grid} />
              <XAxis type="number" dataKey="x" scale="log" domain={[20, 16000]} ticks={[30, 100, 300, 1000, 3000, 10000]} {...axis} allowDuplicatedCategory={false}
                tickFormatter={(v: number) => num(v)} label={{ value: 'Spend per person, USD (log scale)', position: 'insideBottom', offset: -10, fill: '#5B6770', fontSize: 12 }} />
              <YAxis type="number" dataKey="y" domain={[0.6, 1]} ticks={[0.6, 0.7, 0.8, 0.9, 1]} {...axis} width={60} tickFormatter={(v: number) => num(v, 2)}
                label={{ value: 'Care score', angle: -90, position: 'insideLeft', offset: 4, fill: '#5B6770', fontSize: 12 }} />
              {lines.map((l) => <Line key={l.g} data={l.pts} dataKey="y" stroke={l.color} strokeWidth={2} dot={false} isAnimationActive={false} legendType="none" />)}
              {INCOME_ORDER.filter((g) => groups.includes(g)).map((g) => (
                <Scatter key={g} isAnimationActive={false} fill={INCOME_COLOR[g]}
                  data={shown.filter((c) => c.income_group === g).map((c) => ({ x: c.spend, y: c.output_score, c }))}
                  shape={(p: { cx?: number; cy?: number; fill?: string; payload?: { c: { iso3: string; score: number; score_within: number } } }) => {
                    const s = p.payload ? (mode === 'global' ? p.payload.c.score : p.payload.c.score_within) : 0
                    return (
                      <g>
                        <circle cx={p.cx} cy={p.cy} r={5.5} fill={s >= 0.999 ? p.fill : '#FFFFFF'} stroke={p.fill} strokeWidth={2} />
                        {s >= 0.999 || ['GBR', 'DEU'].includes(p.payload?.c.iso3 ?? '') ? <text x={(p.cx ?? 0) + 8} y={(p.cy ?? 0) + 4} fontSize={11} fill="#5B6770" fontFamily="var(--font-mono)">{p.payload?.c.iso3}</text> : null}
                      </g>
                    )
                  }} />
              ))}
              <Tooltip cursor={false} content={({ active, payload }) => {
                const c = (payload?.[0]?.payload as { c?: FrontierData['countries'][number] } | undefined)?.c
                if (!active || !c) return null
                return <TipBox title={c.name} rows={[{ label: 'Efficiency', value: num(scoreOf(c), 2) }, { label: 'Spend', value: `${num(c.spend)} USD` }, { label: 'Care score', value: num(c.output_score, 3) }]} />
              }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-foot text-slate-500">Filled dots score 1 and sit on the frontier. Hollow dots could match their results with fewer inputs. Hover any dot for its name. {mode === 'within' ? 'Each line is one income group’s frontier' : 'The line is the frontier across all 32 systems'} on spend alone; the scores also count doctors, nurses and beds, so a system can score 1 below the line.</p>
      </ChartFrame>

      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="border-b border-line p-6">
          <span className="mb-3 block h-1 w-8 bg-ink-500" aria-hidden />
          <h3 className="text-h3">Where do inputs sit above what the results need?</h3>
          <p className="mt-1 text-small text-slate-500">Least efficient first. Slack is the amount of each input the frontier says could go, for the same results, {mode === 'global' ? 'against all systems' : 'scored against income peers'}.</p>
        </div>
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full min-w-[720px] text-small">
            <thead className="sticky top-0 bg-ink-500 text-left text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">System</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Score</th>
                {f.inputs.map((i) => <th key={i.key} scope="col" className="px-4 py-3 text-right font-semibold">{i.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {ranked.map((c, i) => (
                <tr key={c.iso3} className={i % 2 ? 'bg-paper' : ''}>
                  <th scope="row" className="px-4 py-2 text-left font-medium"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: INCOME_COLOR[c.income_group] }} aria-hidden />{c.name}</th>
                  <td className="px-4 py-2 text-right font-mono tnum">{num(scoreOf(c), 2)}</td>
                  {f.inputs.map((inp) => {
                    const v = mode === 'global' ? c.slack[inp.key] : c.inputs[inp.key] * (1 - c.score_within)
                    return <td key={inp.key} className="px-4 py-2 text-right font-mono tnum" title={v > 0.005 ? `Could deliver the same with ${UNIT[inp.key](v)} fewer` : undefined}>{v > 0.005 ? `−${num(v, inp.key === 'health_spend_per_capita_usd' ? 0 : 2)}` : <span className="text-muted">0</span>}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-6 py-3 text-foot italic text-muted">Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence.</p>
      </div>
    </div>
  )
}
