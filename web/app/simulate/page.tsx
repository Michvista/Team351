import type { Metadata } from 'next'
import { SlidersIcon } from '@/components/icons'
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
        Icon={SlidersIcon}
        finding="Refilling empty posts shortens the queue. Buying beds does not, and it brings a footprint with it."
        lede="Pick a system, then move the sliders. Each card applies what happened inside regions that changed in the same way between 2018 and 2024."
      />
      <Simulator sim={sim} />
      <NextStep href="/load/" label="Load Index and Early Warning" text="Where to act first: who carries the most strain now, and who is heading for trouble." />
    </>
  )
}
