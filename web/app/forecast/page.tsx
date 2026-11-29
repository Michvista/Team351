import type { Metadata } from 'next'
import Link from 'next/link'
import { NextStep, PageHeader, Section } from '@/components/layout/PageHeader'
import { Gloss } from '@/components/ui/Gloss'
import { getData } from '@/lib/data'
import { num } from '@/lib/format'
import { EarlyWarning } from '../load/EarlyWarning'
import { M6Widget } from '../how/Widgets'

export const metadata: Metadata = { title: '2025 forecast', description: 'The early warning model: which regions are forecast to get worse in 2025, why, and how well the model did on 2024.' }

export default function ForecastPage() {
  const ew = getData('early_warning')
  const mc = ew.model_card
  const w = ew.watch
  return (
    <>
      <PageHeader
        eyebrow="2025 forecast"
        finding={<>{w.wait_rise.length} of 212 regions are forecast to see waits rise in {w.year}, and {w.ed_fall.length} to see emergency department performance fall.</>}
        lede={<>These come from the <Gloss k="boosting">early warning model</Gloss>. Tested on 2024 after training on every earlier year, it missed waits by {num(mc.wait.mae.boosted, 2)} weeks on average, against {num(mc.wait.mae.persistence, 2)} for the <Gloss k="persistence">persistence baseline</Gloss>. Every region is listed below with the main reason for its forecast.</>}
      />
      <EarlyWarning ew={ew} />
      <Section kicker="Track record" title="How the model did on 2024, a year it never saw">
        <div className="max-w-2xl"><M6Widget ew={ew} /></div>
      </Section>
      <p className="mt-10 text-small text-slate-700">How the model is built and tested, step by step: <Link href="/how/#m6" className="link">M6 on How it works</Link>.</p>
      <NextStep href="/load/" label="Load Index" text="Accumulated strain against each system's own past." />
    </>
  )
}
