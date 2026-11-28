'use client'
import { cn } from '@/lib/cn'

/** A small radio group drawn as joined buttons. */
export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-control border border-line bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 rounded-[4px] px-3 text-small font-medium transition-colors',
            value === o.value ? 'bg-surface text-ink-500 ring-1 ring-line' : 'text-slate-500 hover:text-ink-500',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
