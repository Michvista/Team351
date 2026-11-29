import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/layout/PageHeader'
import { GLOSSARY } from '@/lib/glossary'

export const metadata: Metadata = { title: 'Glossary', description: 'Every technical term in Allostat, in plain words.' }

const PAGE_NAME: Record<string, string> = {
  '/': 'Front page', '/ledger/': 'Shock Ledger', '/loop/': 'The Loop', '/simulate/': 'Retain vs Buy', '/load/': 'Load Index',
  '/frontier/': 'Efficiency Frontier', '/waste/': 'Hidden Waste', '/how/': 'How it works', '/method/': 'Method and data',
}

export default function GlossaryPage() {
  return (
    <>
      <PageHeader eyebrow="Glossary" finding="Every technical term in Allostat, in plain words."
        lede="Wherever one of these terms first appears on a page, an info icon next to it shows the same plain meaning." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GLOSSARY.map((g) => (
          <li key={g.key} id={g.key} className="flex scroll-mt-24 flex-col rounded-card border border-line bg-surface p-5">
            <h2 className="font-display text-h2 text-ink-500">{g.term}</h2>
            <p className="mt-2 flex-1 text-body text-slate-700">{g.plain}</p>
            <Link href={g.page} className="link mt-4 self-start text-small">See it on {PAGE_NAME[g.page] ?? 'the app'}</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
