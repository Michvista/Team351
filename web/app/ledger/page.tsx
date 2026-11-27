import type { Metadata } from 'next'
import { LedgerIcon } from '@/components/icons'
import { NextStep, PageHeader } from '@/components/layout/PageHeader'
import { getData } from '@/lib/data'
import { share } from '@/lib/format'
import { worldShapes, MAP_H, MAP_W } from '@/lib/world'
import { LedgerView } from './LedgerView'

export const metadata: Metadata = { title: 'Shock Ledger', description: 'How hard each health system was hit, how long it took to turn, and how much damage is still there.' }

export default function LedgerPage() {
  const ledger = getData('ledger')
  const h = ledger.headline
  const waitRecovered = h.country_status_counts.wait.recovered ?? 0
  return (
    <>
      <PageHeader
        eyebrow="Shock Ledger"
        Icon={LedgerIcon}
        finding="Intensive care healed. The queue at the front door did not."
        lede={<>No region is back within one point of its 2019 emergency department score, and only {share(h.regions_wait_within_5pct_of_2019, 1)} of regions are back within 5% of their 2019 elective wait. {waitRecovered} of 32 countries fully cleared the waiting list shock.</>}
      />
      <LedgerView ledger={ledger} shapes={worldShapes()} mapW={MAP_W} mapH={MAP_H} />
      <NextStep href="/loop/" label="The Loop" text="Why the queue stayed: it wore out the people meant to clear it." />
    </>
  )
}
