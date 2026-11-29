import type { Metadata } from 'next'
import { Gloss } from '@/components/ui/Gloss'
import { NextStep, PageHeader } from '@/components/layout/PageHeader'
import { getData } from '@/lib/data'
import { Simulator } from './Simulator'

export const metadata: Metadata = { title: 'Retain vs Buy', description: 'Compare refilling staff posts with buying beds: projected waits, ED performance, patients and footprint.' }

export default function SimulatePage() {
  const sim = getData('simulator')
  return (
    <>
      <PageHeader
        eyebrow="Retain vs Buy"
        finding="Compare refilling staff posts with adding beds, for any of the 32 systems."
        lede={<>This is the <Gloss k="retain">Retain vs Buy</Gloss> choice. Between 2018 and 2024, regions that cut vacancies or added nurses saw shorter elective waits. Regions that added beds saw no measurable change in waits, and showed only a weak, uncertain link with ED times (not significant at the 5% level). The tool applies those estimates to the system you choose, each with a <Gloss k="interval">90% interval</Gloss>.</>}
      />
      <Simulator sim={sim} />
      <NextStep href="/load/" label="Load Index and Early Warning" text="Which systems carry the most strain now, and which to watch in 2025." />
    </>
  )
}
