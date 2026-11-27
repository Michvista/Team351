import Link from 'next/link'
import { ExternalIcon, PulseIcon } from '@/components/icons'
import { NOTEBOOK_URL, REPO_URL } from './nav'

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-line">
      <div className="mx-auto grid max-w-page gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-display text-h3 text-ink-500"><PulseIcon size={18} /> Allostat</p>
          <p className="mt-3 max-w-sm text-small text-slate-500">
            A command centre for health system boards: how much strain each system carried through the pandemic, why most never recovered,
            and how to win back capacity from people instead of procurement.
          </p>
          <p className="mt-4 max-w-sm text-foot italic text-muted">
            The dataset is synthetic. It was simulated for the 10Alytics Global Hackathon 2026. Do not cite these figures as real world evidence.
          </p>
        </div>
        <div>
          <p className="eyebrow">Open the working</p>
          <ul className="mt-3 space-y-2 text-small">
            <li><a className="link inline-flex items-center gap-1.5" href={REPO_URL} target="_blank" rel="noreferrer">Code repository <ExternalIcon size={14} /></a></li>
            <li><a className="link inline-flex items-center gap-1.5" href={NOTEBOOK_URL} target="_blank" rel="noreferrer">Analysis notebook <ExternalIcon size={14} /></a></li>
            <li><Link className="link" href="/method/">Method, formulas and data downloads</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Team 351</p>
          <p className="mt-3 text-small text-slate-500">Michelle Nifemi Olumide and Ifeoma.<br />10Alytics Global Data Hackathon 2026, Track 1: Health.</p>
        </div>
      </div>
    </footer>
  )
}
