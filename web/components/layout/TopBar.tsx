'use client'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { CloseIcon, DownloadIcon, MenuIcon, PulseIcon, SearchIcon } from '@/components/icons'
import { cn } from '@/lib/cn'
import { DEEPER, NAV, REPORT_URL } from './nav'
import { GuideButton } from '@/components/guide/Guide'

type Country = { iso3: string; name: string }

function CountrySearch({ countries, onGo }: { countries: Country[]; onGo?: () => void }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const id = useId()
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return countries
    return countries.filter((c) => c.name.toLowerCase().includes(s) || c.iso3.toLowerCase().startsWith(s))
  }, [q, countries])

  const go = (c: Country) => {
    setQ('')
    setOpen(false)
    onGo?.()
    router.push(`/brief/${c.iso3.toLowerCase()}/`)
  }

  return (
    <div className="relative w-full">
      <label htmlFor={id} className="sr-only">Find a country brief</label>
      <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && matches[active] ? `${id}-${matches[active].iso3}` : undefined}
        autoComplete="off"
        placeholder="Find a country"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, matches.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && matches[active]) go(matches[active])
          if (e.key === 'Escape') setOpen(false)
        }}
        className="h-10 w-full rounded-control border border-line bg-surface pl-9 pr-3 text-small text-ink-500 placeholder:text-slate-500"
      />
      {open ? (
        <ul id={`${id}-list`} role="listbox" className="absolute right-0 top-full z-40 mt-2 max-h-80 w-full min-w-[240px] overflow-y-auto rounded-control border border-line bg-surface py-1">
          {matches.length === 0 ? <li className="px-3 py-2 text-small text-slate-500">No country matches &ldquo;{q}&rdquo;</li> : null}
          {matches.map((c, i) => (
            <li
              key={c.iso3}
              id={`${id}-${c.iso3}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); go(c) }}
              onMouseEnter={() => setActive(i)}
              className={cn('flex cursor-pointer items-center justify-between px-3 py-2 text-small', i === active ? 'bg-teal-50 text-teal-700' : 'text-ink-500')}
            >
              {c.name}
              <span className="font-mono text-foot text-slate-500">{c.iso3}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function Deeper({ path }: { path: string | null }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLLIElement>(null)
  const id = useId()
  const on = DEEPER.some((d) => path?.startsWith(d.href.replace(/\/$/, '')))
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown) }
  }, [open])
  return (
    <li ref={wrap} className="relative">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className={cn('flex h-bar items-center gap-1.5 whitespace-nowrap px-2 text-small transition-colors 2xl:px-3', on ? 'font-medium text-ink-500' : 'text-slate-700 hover:text-ink-500')}>
        Deeper analysis
        <span aria-hidden className={cn('font-mono text-[11px] transition-transform', open ? 'rotate-90' : '')}>&#9656;</span>
      </button>
      {on ? <motion.span layoutId="nav-underline" className="absolute inset-x-2 bottom-0 h-0.5 bg-ink-500" transition={{ type: 'spring', stiffness: 400, damping: 34 }} /> : null}
      {open ? (
        <ul id={id} className="absolute right-0 top-full z-40 w-72 border border-line bg-surface py-1">
          {DEEPER.map(({ href, long, Icon }) => {
            const here = path?.startsWith(href.replace(/\/$/, ''))
            return (
              <li key={href}>
                <Link href={href} aria-current={here ? 'page' : undefined} className={cn('flex h-11 items-center gap-3 px-3 text-small hover:bg-sunken', here ? 'font-medium text-ink-500' : 'text-slate-700')}>
                  <Icon size={18} className={here ? 'text-coral-500' : 'text-teal-500'} />{long}
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}
    </li>
  )
}

export function TopBar({ countries }: { countries: Country[] }) {
  const path = usePathname()
  const [menu, setMenu] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)
  useEffect(() => setMenu(false), [path])
  useEffect(() => {
    if (!menu) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menu])

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-paper">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
      <div className="mx-auto flex h-bar max-w-page items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-ink-500" aria-label="Allostat home">
          <PulseIcon size={22} className="text-coral-500" />
          <span className="font-display text-[20px] font-semibold tracking-tight">Allostat</span>
        </Link>
        <nav aria-label="Pages" className="hidden flex-1 items-center justify-center xl:flex">
          <ul className="flex items-center gap-1">
            {NAV.map(({ href, label, Icon }) => {
              const on = path?.startsWith(href.replace(/\/$/, ''))
              return (
                <li key={href} className="relative">
                  <Link
                    href={href}
                    aria-current={on ? 'page' : undefined}
                    className={cn('group flex h-bar items-center gap-1.5 whitespace-nowrap px-2 text-small transition-colors 2xl:px-3',
                      on ? 'font-medium text-ink-500' : 'text-slate-700 hover:text-ink-500')}
                  >
                    <Icon size={17} className={cn('hidden transition-colors 2xl:inline', on ? 'text-coral-500' : 'text-slate-300 group-hover:text-teal-500')} />
                    {label}
                  </Link>
                  {on ? <motion.span layoutId="nav-underline" className="absolute inset-x-2 bottom-0 h-0.5 bg-ink-500" transition={{ type: 'spring', stiffness: 400, damping: 34 }} /> : null}
                </li>
              )
            })}
            <Deeper path={path} />
          </ul>
        </nav>
        <div className="ml-auto hidden items-center gap-2 xl:flex">
          <a href={REPORT_URL} target="_blank" rel="noopener" className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-control border border-ink-500 px-3 text-small font-medium text-ink-500 hover:bg-ink-500 hover:text-paper">
            <DownloadIcon size={16} />Full report (PDF)
          </a>
          <GuideButton className="flex h-10 items-center gap-1.5 rounded-control px-2 text-small text-slate-700 hover:bg-sunken hover:text-ink-500 [&>span:last-child]:sr-only 2xl:[&>span:last-child]:not-sr-only" />
          <div className="w-40 2xl:w-48"><CountrySearch countries={countries} /></div>
        </div>
        <GuideButton className="ml-auto flex h-10 items-center gap-1.5 px-1 text-small text-slate-700 xl:hidden" />
        <button
          type="button"
          className="flex h-10 items-center gap-2 px-1 text-small font-medium text-ink-500 xl:hidden"
          aria-expanded={menu}
          aria-controls="mobile-menu"
          onClick={() => setMenu((m) => !m)}
        >
          {menu ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          Menu
        </button>
      </div>
      {menu ? (
        <div id="mobile-menu" ref={sheet} className="border-t border-line bg-paper px-4 pb-6 pt-4 xl:hidden">
          <CountrySearch countries={countries} onGo={() => setMenu(false)} />
          <a href={REPORT_URL} target="_blank" rel="noopener" className="mt-3 flex h-11 items-center justify-center gap-2 rounded-control border border-ink-500 text-small font-medium text-ink-500">
            <DownloadIcon size={16} />Full report (PDF)
          </a>
          <p className="mt-5 text-foot font-semibold uppercase tracking-[0.08em] text-slate-500">Start here</p>
          <ul className="mt-1 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {NAV.map(({ href, long, Icon }) => (
              <li key={href}>
                <Link href={href} className="flex h-12 items-center gap-3 border-b border-line px-1 text-body text-ink-500 hover:text-teal-500">
                  <Icon size={20} className="text-teal-500" />
                  {long}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-foot font-semibold uppercase tracking-[0.08em] text-slate-500">Deeper analysis</p>
          <ul className="mt-1 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {DEEPER.map(({ href, long, Icon }) => (
              <li key={href}>
                <Link href={href} className="flex h-12 items-center gap-3 border-b border-line px-1 text-small text-slate-700 hover:text-teal-500">
                  <Icon size={18} className="text-slate-500" />
                  {long}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </header>
  )
}
