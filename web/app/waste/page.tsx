import type { Metadata } from 'next'
import { BedIcon } from '@/components/icons'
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
  return (
    <>
      <PageHeader
        eyebrow="Hidden Waste"
        Icon={BedIcon}
        finding="Capacity is already paid for. It is lost to readmissions and stays longer than peers manage."
        lede={<>If every region matched the best quarter of its income group on readmissions and length of stay, {share(avoid / total)} of all bed days in 2024 would be freed. In the United Kingdom that is {big(gbr.avoidable_bed_days)} bed days a year, with no new procurement.</>}
      />
      <WasteView w={w} />
      <NextStep href="/method/" label="Method and Data" text="Every formula, assumption and limitation behind these numbers." />
    </>
  )
}
