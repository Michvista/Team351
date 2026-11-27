import type { Metadata } from 'next'
import { LoadIcon } from '@/components/icons'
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
        Icon={LoadIcon}
        finding={`${top.name} carries the most accumulated strain of any system in 2024.`}
        lede="Each region is measured against its own 2018 to 2019 level on five strains: elective wait, ED shortfall, ICU occupancy, burnout and vacancies. Move the weights to test whether the ranking holds."
      />
      <LoadRanking load={load} />
      <Section kicker="Early Warning" title="Who is heading for trouble in 2025?">
        <EarlyWarning ew={ew} />
      </Section>
      <NextStep href="/frontier/" label="Efficiency Frontier" text="Who gets the most care from their money, staff and beds." />
    </>
  )
}
