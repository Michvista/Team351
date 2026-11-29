'use client'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { AnimatedNumber } from '@/components/motion/AnimatedNumber'
import { TimeScrubber } from '@/components/motion/TimeScrubber'
import { useTimeline } from '@/components/motion/useTimeline'
import { num } from '@/lib/format'
import { Gloss } from '@/components/ui/Gloss'
import { MiniLine } from './MiniLine'

type Row = { q: string; phase: string; icu: number; ed: number; wait: number; ed_worse: number; wait_worse: number }

const PHASE_NOTE: Record<string, string> = {
  'Pre-Pandemic': 'Before the pandemic. This is the level each system is measured against.',
  'Acute Pandemic': 'Acute phase. Intensive care fills up; planned operations are postponed.',
  Recovery: 'Recovery phase. Intensive care empties, but the emergency department reaches its worst point.',
  'Post-Pandemic': 'After the pandemic. Waits come down slowly; the emergency department stays well below its old level.',
}

/**
 * The pandemic, replayed quarter by quarter. Plays once when it scrolls into view; drag any chart,
 * the track, or use the arrow keys on the track to move through time.
 */
export function Replay({ rows, regions = 212 }: { rows: Row[]; regions?: number }) {
  const labels = rows.map((r) => r.q)
  const t = useTimeline(rows.length, { start: 0, stepMs: 380 })
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box, { once: true, amount: 0.2 })
  const reduce = useReducedMotion()
  useEffect(() => { if (seen && !reduce) t.play() }, [seen]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (reduce) t.seek(rows.length - 1) }, [reduce]) // eslint-disable-line react-hooks/exhaustive-deps

  const r = rows[t.index]
  const base = (k: 'icu' | 'ed' | 'wait') => rows.slice(0, 8).reduce((s, x) => s + x[k], 0) / 8
  const acute: [number, number] = [labels.indexOf('2020 Q2'), labels.indexOf('2021 Q3')]
  const series = [
    { k: 'icu' as const, label: 'ICU beds occupied', unit: '%', domain: [65, 85] as [number, number], color: '#6B4E71', fmt: (v: number) => num(v, 1), worseUp: true },
    { k: 'ed' as const, label: 'ED patients seen within 4 hours', unit: '%', domain: [60, 85] as [number, number], color: '#0E3B43', fmt: (v: number) => num(v, 1), worseUp: false },
    { k: 'wait' as const, label: 'Elective wait', unit: ' weeks', domain: [6, 18] as [number, number], color: '#D9573B', fmt: (v: number) => num(v, 1), worseUp: true },
  ]

  return (
    <div ref={box} className="border-t-2 border-ink-500 pt-4">
      <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[1fr_380px] lg:items-end">
        <div>
          <h2 className="text-h3 text-ink-500">Replay the pandemic, one quarter at a time</h2>
          <p className="mt-1 text-small text-slate-500">Means of 212 regions, 2018 Q1 to 2024 Q4. Press play, or drag across any chart.</p>
        </div>
        <TimeScrubber labels={labels} index={t.index} playing={t.playing} onToggle={t.toggle} onSeek={t.seek} />
      </div>

      <motion.p key={r.phase} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-6 min-h-[48px] max-w-2xl text-body text-ink-500">
        <span className="font-mono text-small text-teal-500">{r.q}</span>&ensp;{PHASE_NOTE[r.phase]}
      </motion.p>

      <div className="mt-4 grid gap-8 md:grid-cols-3">
        {series.map((s) => {
          const b = base(s.k)
          const diff = r[s.k] - b
          const bad = s.worseUp ? diff > 0.5 : diff < -0.5
          return (
            <div key={s.k}>
              <p className="text-small text-slate-500"><Gloss k={s.k === 'icu' ? 'icu' : s.k === 'ed' ? 'ed4hr' : 'elective'}>{s.label}</Gloss></p>
              <p className="mt-1 flex items-baseline gap-3">
                <AnimatedNumber value={r[s.k]} format={(v) => `${num(v, 1)}${s.unit === '%' ? '%' : ''}`} className="font-mono text-[28px] leading-none tnum text-ink-500" />
                {s.unit !== '%' ? <span className="text-small text-slate-500">weeks</span> : null}
                <span className={`font-mono text-foot tnum ${bad ? 'text-coral-700' : 'text-slate-500'}`}>
                  {diff >= 0 ? '+' : '−'}{num(Math.abs(diff), 1)} vs before
                </span>
              </p>
              <div className="mt-2"><MiniLine values={rows.map((x) => x[s.k])} labels={labels} index={t.index} onSeek={t.seek} baseline={b} domain={s.domain} color={s.color} band={acute} format={s.fmt} unit={s.unit} label={s.label} /></div>
            </div>
          )
        })}
      </div>

      <div className="mt-6 grid gap-6 border-t border-line pt-5 sm:grid-cols-2">
        {([['ed_worse', 'regions with ED performance more than a point below their own 2018 to 2019 level', '#0E3B43'], ['wait_worse', 'regions with waits more than 5% above their own 2018 to 2019 level', '#D9573B']] as const).map(([k, text, c]) => (
          <div key={k}>
            <p className="flex items-baseline gap-2">
              <AnimatedNumber value={r[k]} format={(v) => String(Math.round(v))} className="font-mono text-[22px] tnum text-ink-500" />
              <span className="font-mono text-small text-slate-500">of {regions}</span>
            </p>
            <div className="mt-2 h-2 rounded-full bg-sunken" aria-hidden>
              <motion.div className="h-2 rounded-full" style={{ background: c }} initial={false} animate={{ width: `${(r[k] / regions) * 100}%` }} transition={{ duration: 0.35 }} />
            </div>
            <p className="mt-2 text-small text-slate-700">{text}{k === 'ed_worse' ? <Gloss k="baseline">{null}</Gloss> : null}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-foot italic text-muted">Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence. Even before the pandemic some regions sit below their own average; that is ordinary quarter to quarter variation.</p>
    </div>
  )
}
