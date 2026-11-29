import type { Metadata } from 'next'
import { Gloss } from '@/components/ui/Gloss'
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
        finding={<>{waitRecovered} of 32 systems have recovered from their waiting list shock, with 10% or less of it left. None has its emergency department back at its 2019 level.</>}
        lede={<><Gloss k="icu">Intensive care occupancy</Gloss> returned to its old level by 2023. <Gloss k="elective">Elective waits</Gloss> and <Gloss k="ed4hr">emergency department times</Gloss> did not: only {share(h.regions_wait_within_5pct_of_2019, 1)} of the <Gloss k="region">212 regions</Gloss> are back within 5% of their 2019 wait. Select any country to see its <Gloss k="triangle">resilience triangle</Gloss> against its own <Gloss k="baseline">baseline</Gloss>.</>}
      />
      <LedgerView ledger={ledger} shapes={worldShapes()} mapW={MAP_W} mapH={MAP_H} />
      <NextStep href="/loop/" label="The Loop" text="How the waiting list and the workforce affected each other." />
    </>
  )
}
