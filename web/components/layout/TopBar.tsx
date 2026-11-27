'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { CloseIcon, MenuIcon, PulseIcon, SearchIcon } from '@/components/icons'
import { cn } from '@/lib/cn'
import { NAV } from './nav'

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
        <ul id={`${id}-list`} role="listbox" className="absolute right-0 top-full z-40 mt-2 max-h-80 w-full min-w-[240px] overflow-y-auto rounded-control border border-line bg-surface py-1 shadow-card">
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
    <header className="no-print sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-[2px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
      <div className="mx-auto flex h-bar max-w-page items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Allostat home">
          <span className="flex h-8 w-8 items-center justify-center rounded-[7px] bg-ink-500 text-white"><PulseIcon size={20} /></span>
          <span className="font-display text-[20px] font-semibold tracking-tight text-ink-500">Allostat</span>
        </Link>
        <nav aria-label="Pages" className="hidden flex-1 items-center justify-center lg:flex">
          <ul className="flex items-center gap-1">
            {NAV.map(({ href, label, Icon }) => {
              const on = path?.startsWith(href.replace(/\/$/, ''))
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={on ? 'page' : undefined}
                    className={cn('flex h-9 items-center gap-1.5 rounded-control px-2.5 text-small font-medium transition-colors xl:px-3',
                      on ? 'bg-ink-500 text-white' : 'text-slate-700 hover:bg-sunken hover:text-ink-500')}
                  >
                    <Icon size={16} />
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="ml-auto hidden w-56 lg:block"><CountrySearch countries={countries} /></div>
        <button
          type="button"
          className="ml-auto flex h-10 items-center gap-2 rounded-control border border-line bg-surface px-3 text-small font-medium text-ink-500 lg:hidden"
          aria-expanded={menu}
          aria-controls="mobile-menu"
          onClick={() => setMenu((m) => !m)}
        >
          {menu ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          Menu
        </button>
      </div>
      {menu ? (
        <div id="mobile-menu" ref={sheet} className="border-t border-line bg-paper px-4 pb-6 pt-4 lg:hidden">
          <CountrySearch countries={countries} onGo={() => setMenu(false)} />
          <ul className="mt-4 grid grid-cols-1 gap-1 sm:grid-cols-2">
            {NAV.map(({ href, long, Icon }) => (
              <li key={href}>
                <Link href={href} className="flex h-11 items-center gap-3 rounded-control px-3 text-body text-ink-500 hover:bg-sunken">
                  <Icon size={20} className="text-teal-500" />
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
