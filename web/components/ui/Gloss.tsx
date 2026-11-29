'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { InfoIcon } from '@/components/icons'
import { GLOSS, type GlossKey } from '@/lib/glossary'

/**
 * A term followed by an info icon. Hover, focus or tap the icon to read its plain meaning
 * from the glossary; Escape or tapping elsewhere closes it. The text stays readable without it.
 */
export function Gloss({ k, children }: { k: GlossKey; children?: React.ReactNode }) {
  const g = GLOSS[k]
  const [open, setOpen] = useState(false)
  const id = useId()
  const wrap = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown) }
  }, [open])
  return (
    <span ref={wrap} className="relative inline">
      {/* Pass {null} as the child for an icon only tooltip after existing text. */}
      {children === null ? null : (children ?? g.term)}
      <button
        type="button"
        aria-label={`What ${g.term} means`}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="relative top-[2px] ml-0.5 inline-flex h-4 w-4 items-center justify-center align-baseline text-teal-500 hover:text-teal-700"
      >
        <InfoIcon size={14} />
      </button>
      {open ? (
        <span id={id} role="tooltip" className="absolute bottom-full left-0 z-40 mb-2 block w-64 max-w-[78vw] rounded-tip bg-ink-500 px-3 py-2 text-left font-sans text-tip font-normal not-italic leading-snug tracking-normal text-white">
          <span className="block font-semibold">{g.term}</span>
          <span className="mt-1 block text-ink-50">{g.plain}</span>
        </span>
      ) : null}
    </span>
  )
}
