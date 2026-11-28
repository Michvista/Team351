'use client'
import { useState } from 'react'

export interface MapShape { id: string; iso3: string | null; d: string }

/**
 * Light choropleth. Countries outside the dataset sit in Sunken; dataset countries take the fill
 * passed in and are keyboard focusable buttons. The label for each also names its value in words.
 */
export function WorldMap({
  shapes, fill, label, onSelect, selected, width, height,
}: { shapes: MapShape[]; fill: Record<string, string>; label: Record<string, string>; onSelect: (iso3: string) => void; selected?: string | null; width: number; height: number }) {
  const [hover, setHover] = useState<string | null>(null)
  const active = shapes.filter((s) => s.iso3 && fill[s.iso3])
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="group" aria-label="World map of the 32 countries in the dataset">
        <g>
          {shapes.filter((s) => !(s.iso3 && fill[s.iso3])).map((s) => <path key={s.id} d={s.d} fill="#EFEDE7" stroke="#F6F4EF" strokeWidth={0.5} />)}
        </g>
        <g>
          {active.map((s) => {
            const iso = s.iso3!
            const on = hover === iso || selected === iso
            return (
              <path
                key={s.id}
                d={s.d}
                fill={fill[iso]}
                stroke={on ? '#0E3B43' : '#FFFFFF'}
                strokeWidth={on ? 1.5 : 0.6}
                tabIndex={0}
                role="button"
                aria-label={label[iso]}
                className="cursor-pointer outline-none transition-[fill] duration-300 ease-out focus-visible:stroke-[#0E3B43] focus-visible:[stroke-width:2] motion-reduce:transition-none"
                onMouseEnter={() => setHover(iso)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(iso)}
                onBlur={() => setHover(null)}
                onClick={() => onSelect(iso)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(iso) } }}
              />
            )
          })}
        </g>
      </svg>
      <p aria-live="polite" className="pointer-events-none absolute left-3 top-3 rounded-tip bg-ink-500 px-3 py-1.5 text-tip text-white" hidden={!hover}>
        {hover ? label[hover] : ''}
      </p>
    </div>
  )
}
