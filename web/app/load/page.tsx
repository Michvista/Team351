import type { Metadata } from 'next'
import { Gloss } from '@/components/ui/Gloss'
import { NextStep, PageHeader, Section } from '@/components/layout/PageHeader'
import { getData } from '@/lib/data'
import { LoadRanking } from './LoadRanking'
import { EarlyWarning } from './EarlyWarning'

export const metadata: Metadata = { title: 'Load Index and Early Warning', description: 'Who carries the most accumulated strain now, and who is heading for trouble in 2025.' }

export default function LoadPage() {
  const load = getData('load')
  const ew = getData('early_warning')
  const top = load.countries[0]
  return (
    <>
      <PageHeader
        eyebrow="Load Index and Early Warning"
        finding={`${top.name} carries the most accumulated strain of any system in 2024.`}
        lede={<>The <Gloss k="load">Load Index</Gloss> scores accumulated strain, or <Gloss k="allostatic">allostatic load</Gloss>. Each region is measured against its own 2018 to 2019 level on five strains: elective wait, ED shortfall, ICU occupancy, burnout and vacancies. The weights are adjustable; moving any one by 0.1 shifts the top five by two places at most.</>}
      />
      <LoadRanking load={load} />
      <Section kicker="Early Warning" title="A 2025 watch list, and why it is only a watch list">
        <EarlyWarning ew={ew} />
      </Section>
      <NextStep href="/frontier/" label="Efficiency Frontier" text="How much care each system delivers for its money, staff and beds." />
    </>
  )
}
