import type { Metadata } from 'next'
import { FrontierIcon } from '@/components/icons'
import { NextStep, PageHeader } from '@/components/layout/PageHeader'
import { getData } from '@/lib/data'
import { FrontierView } from './FrontierView'

export const metadata: Metadata = { title: 'Efficiency Frontier', description: 'Who gets the most care from their spending, staff and beds, and where inputs sit idle.' }

export default function FrontierPage() {
  const f = getData('frontier')
  const hi = f.countries.filter((c) => c.income_group === 'High income')
  const best = hi.filter((c) => c.score >= 0.999).map((c) => c.name)
  const gbr = f.countries.find((c) => c.iso3 === 'GBR')!
  return (
    <>
      <PageHeader
        eyebrow="Efficiency Frontier"
        Icon={FrontierIcon}
        finding="More money did not buy more care. Most rich systems could match their results with far fewer inputs."
        lede={<>Among high income systems, {best.join(' and ')} sit on the frontier. The United Kingdom scores {gbr.score.toFixed(2)}: its 2024 results were reachable with {Math.round((1 - gbr.score) * 100)}% less of every input.</>}
      />
      <FrontierView f={f} />
      <NextStep href="/waste/" label="Hidden Waste" text="Capacity already paid for and lost to avoidable bed days." />
    </>
  )
}
