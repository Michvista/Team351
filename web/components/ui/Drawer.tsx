'use client'
import { AnimatePresence, motion } from 'framer-motion'
import { Xmark } from 'iconoir-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/** Slides in from the right. 480px on desktop, full screen on phone. Escape and backdrop close it; focus moves in and returns. */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const opener = useRef<Element | null>(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (!open) return
    opener.current = document.activeElement
    const t = setTimeout(() => panel.current?.focus(), 0)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      ;(opener.current as HTMLElement | null)?.focus?.()
    }
  }, [open, onClose])
  if (!mounted) return null
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div key="drawer" className="fixed inset-0 z-[60]" initial={{ opacity: 1 }} exit={{ opacity: 1 }}>
          <motion.div className="absolute inset-0 bg-ink-900/30" onClick={onClose} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 36 }}
            className="absolute inset-y-0 right-0 flex w-full flex-col bg-paper outline-none sm:w-[480px] sm:border-l sm:border-line"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-6">
              <p className="font-display text-h2 text-ink-500">{title}</p>
              <button type="button" onClick={onClose} className="rounded-control p-2 text-slate-500 hover:bg-sunken hover:text-ink-500" aria-label="Close">
                <Xmark width={20} height={20} strokeWidth={1.8} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
