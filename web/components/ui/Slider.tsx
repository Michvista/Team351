'use client'
import { useId } from 'react'

/** Teal track fill, white thumb with teal border, value shown above in mono. */
export function Slider({
  label, value, min, max, step, onChange, format = (v) => String(v), hint,
}: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string; hint?: string }) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-small font-medium text-ink-500">{label}</label>
        <output htmlFor={id} className="font-mono text-small tnum text-ink-500">{format(value)}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="allo-range mt-3 w-full"
        style={{ ['--pct' as string]: `${pct}%` }}
      />
      {hint ? <p className="mt-1 text-foot text-slate-500">{hint}</p> : null}
    </div>
  )
}
