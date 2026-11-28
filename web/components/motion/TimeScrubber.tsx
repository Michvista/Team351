'use client'
import { Pause, Play } from 'iconoir-react'
import { useId } from 'react'

/**
 * Play button plus a draggable track over the steps. Tick labels under the track; the current
 * step is announced politely so keyboard and screen reader users can follow the replay.
 */
export function TimeScrubber({
  labels, index, playing, onToggle, onSeek, tickEvery = 4, tickFormat = (l: string) => l.slice(0, 4), label = 'Quarter',
}: { labels: string[]; index: number; playing: boolean; onToggle: () => void; onSeek: (i: number) => void; tickEvery?: number; tickFormat?: (l: string) => string; label?: string }) {
  const id = useId()
  const pct = labels.length > 1 ? (index / (labels.length - 1)) * 100 : 100
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={onToggle}
        aria-label={playing ? 'Pause replay' : 'Play replay'}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-500 text-white transition-colors hover:bg-teal-700"
      >
        {playing ? <Pause width={20} height={20} strokeWidth={1.8} /> : <Play width={20} height={20} strokeWidth={1.8} />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-small text-slate-500">{label}</label>
          <output htmlFor={id} aria-live="polite" className="font-mono text-small tnum text-ink-500">{labels[index]}</output>
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={labels.length - 1}
          step={1}
          value={index}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-valuetext={labels[index]}
          className="allo-range mt-2 w-full"
          style={{ ['--pct' as string]: `${pct}%` }}
        />
        <div className="relative mt-1 h-4 text-foot text-slate-500" aria-hidden>
          {labels.map((l, i) => i % tickEvery === 0 ? (
            <span key={l} className="absolute -translate-x-1/2 font-mono text-[10px]" style={{ left: `${(i / (labels.length - 1)) * 100}%` }}>{tickFormat(l)}</span>
          ) : null)}
        </div>
      </div>
    </div>
  )
}
