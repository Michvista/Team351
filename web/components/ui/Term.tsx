'use client'
import { useId, useState } from 'react'

/** Plain word first, the technical term in a tooltip. Opens on hover, focus and tap. */
export function Term({ children, tech, explain }: { children: React.ReactNode; tech: string; explain?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <span className="relative inline-block">
      <button
        type="button"
        aria-describedby={id}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="cursor-help border-b border-dotted border-slate-300 text-inherit"
      >
        {children}
      </button>
      <span
        id={id}
        role="tooltip"
        className={`absolute bottom-full left-1/2 z-30 mb-2 w-60 -translate-x-1/2 rounded-tip bg-ink-500 px-3 py-2 text-left font-sans text-tip font-normal not-italic text-white ${open ? 'block' : 'hidden'}`}
      >
        <span className="font-semibold">{tech}</span>
        {explain ? <span className="mt-1 block text-ink-100">{explain}</span> : null}
      </span>
    </span>
  )
}
