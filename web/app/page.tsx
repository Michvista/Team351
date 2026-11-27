import Link from 'next/link'
import { LoopDiagram } from '@/components/charts/LoopDiagram'
import { ArrowIcon, PulseIcon } from '@/components/icons'
import { ButtonLink } from '@/components/ui/Button'
import { Kpi } from '@/components/ui/Kpi'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
import { getData } from '@/lib/data'
import { num, share } from '@/lib/format'
import { loopLabels } from '@/lib/loopLabels'

export default function FrontDoor() {
  const s = getData('summary')
  const loop = getData('loop')
  const h = s.headline
  const worse = h.worse_after_2021
  const worseName = worse.length === 1 ? s.countries.find((c) => c.iso3 === worse[0])?.name : null

  return (
    <>
      <section className="grid items-center gap-10 pb-12 pt-10 md:pt-20 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="eyebrow flex items-center gap-2"><PulseIcon size={16} className="text-teal-500" />For health authority boards</p>
          <h1 className="mt-5 font-display text-[36px] font-semibold leading-[1.1] tracking-[-0.01em] text-ink-500 sm:text-display" style={{ textWrap: 'balance' }}>
            The pandemic left a queue. The queue wore out the staff. Staff, not money or beds, decided who recovered.
          </h1>
          <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-slate-700">
            Allostat measures the strain 32 health systems carried from 2018 to 2024 and shows where a board should act first.
            The cheapest and greenest capacity you can buy is the staff you already have. <strong className="font-semibold text-ink-500">Retain before you buy.</strong>
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/ledger/">See who recovered <ArrowIcon size={18} /></ButtonLink>
            <ButtonLink href="/simulate/" variant="secondary">Try the simulator</ButtonLink>
          </div>
        </div>
        <Link href="/loop/" className="block rounded-card border border-line bg-surface p-4 shadow-card transition-colors hover:border-teal-200 sm:p-6" aria-label="Open The Loop">
          <LoopDiagram labels={loopLabels(loop)} compact />
          <p className="mt-2 text-center text-foot italic text-muted">{SYNTHETIC_NOTICE}</p>
        </Link>
      </section>

      <section aria-labelledby="tiles" className="border-t border-line pt-10">
        <h2 id="tiles" className="eyebrow">Where the system stands</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi tone="coral" href="/ledger/" label="Emergency low point" value={num(h.ed_low.value, 1)} unit="%"
               context={`of ED patients seen in 4 hours in ${h.ed_low.quarter}, against ${num(h.ed_low.mean_2019, 1)}% in 2019. It broke after the pandemic, not during it.`} />
          <Kpi tone="coral" href="/ledger/" label="Regions back on ED" value={share(h.regions_ed_recovered)} unit=""
               context="of 212 regions are within one point of their 2019 emergency department score in 2024." />
          <Kpi tone="amber" href="/ledger/" label="Backlog cleared" value={share(h.regions_wait_recovered, 1)} unit=""
               context={`of regions are back within 5% of their 2019 elective wait. Waits went from ${num(h.wait_by_year['2019'], 1)} to ${num(h.wait_by_year['2021'], 1)} weeks and are ${num(h.wait_by_year['2024'], 1)} now.`} />
          <Kpi tone="ink" href={worse.length === 1 ? `/brief/${worse[0].toLowerCase()}/` : '/ledger/'} label="Worse after 2021" value={`${worse.length} of 32`} unit=""
               context={worseName ? `${worseName} is the only system whose waits rose after 2021: ${num(h.uk_wait['2021'], 1)} weeks then, ${num(h.uk_wait['2024'], 1)} in 2024.` : 'systems saw waits rise after 2021.'} />
        </div>
        <p className="mt-4 text-foot italic text-muted">{SYNTHETIC_NOTICE}</p>
      </section>
    </>
  )
}
