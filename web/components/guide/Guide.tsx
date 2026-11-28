'use client'
import { AnimatePresence, motion } from 'framer-motion'
import { NavArrowLeft, NavArrowRight, Xmark } from 'iconoir-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BedIcon, BriefIcon, FlaskIcon, FrontierIcon, LedgerIcon, LoadIcon, LoopIcon, PulseIcon, SearchIcon, SlidersIcon,
} from '@/components/icons'

type Step = { path?: string; Icon: React.ComponentType<{ size?: number; className?: string }>; title: string; body: string; tryIt: string }

const STEPS: Step[] = [
  { Icon: PulseIcon, title: 'Welcome to Allostat', body: 'Allostat follows 212 health system regions in 32 countries from 2018 to 2024 and asks one board level question: where should we act first, and what happens if we do?', tryIt: 'Every chart here moves when you touch it. This guide shows you what to press. The data is synthetic, made for the hackathon.' },
  { path: '/', Icon: PulseIcon, title: 'Replay the pandemic', body: 'On the front page, three linked charts replay intensive care, emergency department times and waiting lists quarter by quarter.', tryIt: 'Press play, or drag across any chart to scrub through time. The numbers above each chart update as you go.' },
  { path: '/ledger/', Icon: LedgerIcon, title: 'Shock Ledger', body: 'How deep each system fell, when it turned, and how much of the shock is left in 2024.', tryIt: 'Press play to watch the shock spread across the map and recede. Select any country on the map or in the table to open its full record.' },
  { path: '/loop/', Icon: LoopIcon, title: 'The Loop', body: 'Why most systems stalled: the queue grew, staff burned out, posts went empty, and capacity shrank.', tryIt: 'Select an arrow or a box to see the number behind it. Further down, point at a dot to follow one region across seven years.' },
  { path: '/simulate/', Icon: SlidersIcon, title: 'Retain vs Buy', body: 'The decision tool: compare refilling staff posts with buying beds, for any of the 32 systems.', tryIt: 'Choose a system, then drag the sliders. The dot shows the projection, the band its likely range, the line where you are today.' },
  { path: '/load/', Icon: LoadIcon, title: 'Load Index and watch list', body: 'Accumulated strain against each system’s own past, plus a 2025 watch list from the early warning model.', tryIt: 'Press play to race the years, or move the weights and watch the ranking reorder. The model card shows how the forecast scores against the simple rule "next year equals this year", under two test designs.' },
  { path: '/frontier/', Icon: FrontierIcon, title: 'Efficiency Frontier', body: 'How much care each system delivers for its money, staff and beds.', tryIt: 'Point at or tap any dot to draw lines to the systems it is benchmarked against. Switch to income peers for a fairer comparison.' },
  { path: '/waste/', Icon: BedIcon, title: 'Hidden Waste', body: 'Bed days lost to readmissions and stays longer than peers, turned into beds, patients and footprint.', tryIt: 'Pick a system and change the occupancy assumption. Every footprint factor lists its published source.' },
  { path: '/brief/gbr/', Icon: BriefIcon, title: 'Board briefs', body: 'One printable page for each country: status, strain, archetype, three findings and three actions.', tryIt: 'Use the search box at the top to find any country, then print or save the brief as a PDF.' },
  { path: '/how/', Icon: FlaskIcon, title: 'How it works', body: 'The ten analysis modules, each with the idea, the code, a live worked example and what to say if asked.', tryIt: 'Look for “How this is measured” under any chart: one tap shows the formula behind the number.' },
]

const SEEN = 'allostat-guide-seen-v1'
const read = () => { try { return localStorage.getItem(SEEN) } catch { return '1' } }
const write = () => { try { localStorage.setItem(SEEN, '1') } catch { /* private mode: show again next time */ } }

/** Ask the guide to open from anywhere: window.dispatchEvent(new CustomEvent('allostat:guide')). */
export function openGuide() { window.dispatchEvent(new CustomEvent('allostat:guide')) }

export function Guide() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [mounted, setMounted] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const opener = useRef<Element | null>(null)

  const stepFor = useCallback((p: string | null) => {
    const k = STEPS.findIndex((s) => s.path && s.path !== '/' && p?.startsWith(s.path.replace(/gbr\/$/, '')))
    return k > 0 ? k : 0
  }, [])

  useEffect(() => {
    setMounted(true)
    const onOpen = () => { opener.current = document.activeElement; setI(stepFor(window.location.pathname)); setDir(1); setOpen(true) }
    window.addEventListener('allostat:guide', onOpen)
    const t = read() ? null : setTimeout(onOpen, 900)
    return () => { window.removeEventListener('allostat:guide', onOpen); if (t) clearTimeout(t) }
  }, [stepFor])

  const close = useCallback(() => { setOpen(false); write(); (opener.current as HTMLElement | null)?.focus?.() }, [])
  const go = useCallback((d: number) => { setDir(d); setI((x) => Math.max(0, Math.min(STEPS.length - 1, x + d))) }, [])

  useEffect(() => {
    if (!open) return
    card.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'Tab' && card.current) {
        // Keep focus inside the dialog.
        const f = card.current.querySelectorAll<HTMLElement>('button, a[href]')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close, go])

  if (!mounted) return null
  const s = STEPS[i]
  const here = s.path && (s.path === '/' ? path === '/' : path?.startsWith(s.path.replace(/gbr\/$/, '')))

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div key="guide" className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink-900/40" onClick={close} aria-hidden />
          <motion.div
            ref={card}
            role="dialog"
            aria-modal="true"
            aria-labelledby="guide-title"
            tabIndex={-1}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="relative w-full max-w-lg overflow-hidden rounded-t-card bg-paper outline-none sm:rounded-card sm:border sm:border-line"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <p className="font-mono text-foot text-slate-500">Guide {i + 1} of {STEPS.length}</p>
              <button type="button" onClick={close} aria-label="Close guide" className="rounded-control p-1.5 text-slate-500 hover:bg-sunken hover:text-ink-500"><Xmark width={20} height={20} strokeWidth={1.6} /></button>
            </div>
            <div className="relative min-h-[260px] px-6 pb-4 pt-6">
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div key={i} custom={dir} initial={{ x: dir * 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: dir * -40, opacity: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
                  <s.Icon size={36} className="text-coral-500" />
                  <h2 id="guide-title" className="mt-4 font-display text-h1 text-ink-500">{s.title}</h2>
                  <p className="mt-3 text-body text-slate-700">{s.body}</p>
                  <p className="mt-4 bg-teal-50 px-4 py-3 text-small text-teal-700"><strong className="font-semibold">Try it. </strong>{s.tryIt}</p>
                  {s.path && !here ? <Link href={s.path} onClick={() => setOpen(true)} className="link mt-4 inline-block text-small font-medium">Go to {s.title}</Link> : null}
                  {s.path === '/brief/gbr/' ? <p className="mt-3 flex items-center gap-2 text-foot text-slate-500"><SearchIcon size={14} />The search box is at the top right, or under Menu on a phone.</p> : null}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
              <div className="flex gap-1.5" aria-hidden>
                {STEPS.map((_, k) => <button key={k} type="button" tabIndex={-1} onClick={() => { setDir(k > i ? 1 : -1); setI(k) }} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-ink-500' : 'w-1.5 bg-line hover:bg-slate-300'}`} />)}
              </div>
              <div className="flex items-center gap-2">
                {i > 0 ? <button type="button" onClick={() => go(-1)} className="flex h-10 items-center gap-1 rounded-control px-3 text-small text-slate-700 hover:bg-sunken"><NavArrowLeft width={18} height={18} strokeWidth={1.6} />Back</button>
                  : <button type="button" onClick={close} className="h-10 rounded-control px-3 text-small text-slate-700 hover:bg-sunken">Skip</button>}
                {i < STEPS.length - 1
                  ? <button type="button" onClick={() => go(1)} className="flex h-10 items-center gap-1 rounded-control bg-ink-500 px-4 text-small font-medium text-white hover:bg-teal-700">Next<NavArrowRight width={18} height={18} strokeWidth={1.6} /></button>
                  : <button type="button" onClick={close} className="h-10 rounded-control bg-ink-500 px-4 text-small font-medium text-white hover:bg-teal-700">Start exploring</button>}
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}

export function GuideButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openGuide} className={className} aria-label="Open the guide to using Allostat">
      <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full border border-current font-mono text-[11px]">?</span>
      <span>Guide</span>
    </button>
  )
}
