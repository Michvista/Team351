import type { Metadata } from 'next'
import { Gloss } from '@/components/ui/Gloss'
import { NextStep, PageHeader } from '@/components/layout/PageHeader'
import { getData } from '@/lib/data'
import { big, share } from '@/lib/format'
import { WasteView } from './WasteView'

export const metadata: Metadata = { title: 'Hidden Waste', description: 'Avoidable bed days turned into beds, patients and environmental footprint.' }

export default function WastePage() {
  const w = getData('waste')
  const total = w.countries.reduce((s, c) => s + c.total_bed_days, 0)
  const avoid = w.countries.reduce((s, c) => s + c.avoidable_bed_days, 0)
  const gbr = w.countries.find((c) => c.iso3 === 'GBR')!
  const ex = w.countries.filter((c) => c.iso3 !== 'JPN' && c.iso3 !== 'KOR')
  const avoidEx = ex.reduce((s, c) => s + c.avoidable_bed_days, 0)
  const totalEx = ex.reduce((s, c) => s + c.total_bed_days, 0)
  return (
    <>
      <PageHeader
        eyebrow="Hidden Waste"
        finding={<>In 2024 the United Kingdom used {big(gbr.avoidable_bed_days)} bed days on readmissions and stays longer than its peer regions manage.</>}
        lede={<>These are <Gloss k="avoidable">avoidable bed days</Gloss>: {share(gbr.avoidable_share, 1)} of its occupied <Gloss k="bedday">bed days</Gloss>, which could be freed without buying anything if every region matched the best quarter of high income regions. Across the 32 systems the share is {share(avoidEx / totalEx)} excluding Japan and South Korea, whose long stays include long term care. Choose a system and an occupancy assumption below.</>}
      />
      <WasteView w={w} />
      <NextStep href="/method/" label="Method and Data" text="The formulas, assumptions and checks behind every page." />
    </>
  )
}
