import Link from 'next/link'
import { NOTEBOOK_URL, REPO_URL } from './nav'
import { Gloss } from '@/components/ui/Gloss'

export function Footer() {
  return (
    <footer className="no-print mt-20 border-t border-line">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-8 text-small text-slate-500 sm:px-6 md:flex-row md:items-start md:justify-between">
        <p className="max-w-xl">
          Allostat is Team 351&apos;s entry to the 10Alytics Global Data Hackathon 2026, Track 1: Health, by Michelle Nifemi Olumide.
          The dataset is <Gloss k="synthetic">synthetic</Gloss>: every performance, workforce and spending figure is simulated.
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li><a className="link" href={REPO_URL} target="_blank" rel="noreferrer">Code</a></li>
          <li><a className="link" href={NOTEBOOK_URL} target="_blank" rel="noreferrer">Notebook</a></li>
          <li><Link className="link" href="/method/">Method and data</Link></li>
          <li><Link className="link" href="/glossary/">Glossary</Link></li>
        </ul>
      </div>
    </footer>
  )
}
