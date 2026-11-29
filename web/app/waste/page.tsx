import type { Metadata } from 'next'
import { Gloss } from '@/components/ui/Gloss'
import { NextStep, PageHeader } from '@/components/layout/PageHeader'
import { getData } from '@/lib/data'
import { big, money, moneyRange, num, share } from '@/lib/format'
import { ConsumptionLedger } from '@/components/ConsumptionLedger'
import { Formula } from '@/components/ui/Formula'
import { SYNTHETIC_NOTICE } from '@/components/ui/ChartFrame'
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
  const uk = w.consumption.find((c) => c.iso3 === 'GBR')!
  const nhs = uk.cost.nhs!
  const ukc = w.costs.uk
  const rows = [...w.consumption].sort((a, b) => (b.cost.who?.low ?? -1) - (a.cost.who?.low ?? -1))
  return (
    <>
      <PageHeader
        eyebrow="Hidden Waste"
        finding={<>In 2024 the United Kingdom used {big(gbr.avoidable_bed_days)} bed days on readmissions and stays longer than its peer regions manage, at a cost of {moneyRange(nhs)}.</>}
        lede={<>These are <Gloss k="avoidable">avoidable bed days</Gloss>: {share(gbr.avoidable_share, 1)} of its occupied <Gloss k="bedday">bed days</Gloss>, which could be freed without buying anything if every region matched the best quarter of high income regions. Across the 32 systems the share is {share(avoidEx / totalEx)} excluding Japan and South Korea, whose long stays include long term care. Choose a system and an occupancy assumption below.</>}
      />
      <WasteView w={w} />

      <section id="cost" className="mt-16 scroll-mt-24" aria-labelledby="cost-h">
        <h2 id="cost-h" className="max-w-3xl font-display text-h2 text-ink-500">What the avoidable bed days cost</h2>
        <p className="mt-3 max-w-3xl text-body text-slate-700">Each figure is the 2024 avoidable bed days at 85% occupancy, multiplied by a published cost per bed day. We give a low to high range, never a single number, and we name the price year, because the costs were measured in different years from the simulated bed days.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.4fr]">
          <div className="border-t-2 border-ink-500 pt-3">
            <p className="text-foot text-slate-500">United Kingdom, {num(uk.avoidable_bed_days)} avoidable bed days in {uk.year} (85% occupancy)</p>
            <p className="mt-2 font-mono text-[30px] leading-tight tnum text-ink-500">{moneyRange(nhs)}</p>
            <p className="mt-1 text-small text-slate-700">a year, at £{ukc.low} to £{ukc.high} per bed day.</p>
          </div>
          <ul className="space-y-3 border-t-2 border-ink-500 pt-3 text-small text-slate-700">
            <li><strong className="font-semibold text-ink-500">Low, £{ukc.low}.</strong> <a className="link" href={ukc.low_source.url}>{ukc.low_source.name}</a>. {ukc.low_source.note}</li>
            <li><strong className="font-semibold text-ink-500">High, £{ukc.high}.</strong> <a className="link" href={ukc.high_source.url}>{ukc.high_source.name}</a>. {ukc.high_source.note}</li>
            <li><strong className="font-semibold text-ink-500">Cross check.</strong> WHO-CHOICE puts a UK bed day at US${num(uk.cost.who!.per_day_low, 0)} to US${num(uk.cost.who!.per_day_high, 0)} in 2010 prices, which gives {moneyRange(uk.cost.who!)} for the same bed days.</li>
          </ul>
        </div>

        <div className="mt-10 border-t-2 border-ink-500">
          <div className="pb-3 pt-4">
            <h3 className="text-h3">Every system, as a lower bound</h3>
            <p className="mt-1 max-w-3xl text-small text-slate-500">There is no one national cost series for all 32 systems, so other countries use the WHO-CHOICE model cost per bed day, in 2010 US dollars. It covers only the hotel part of a stay (staff, food, cleaning and capital, not drugs or tests), so these are lower bounds. Low uses a primary hospital, high a tertiary one.</p>
          </div>
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full min-w-[640px] text-small">
              <thead className="sticky top-0 border-b-2 border-ink-500 bg-paper text-left text-ink-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">System</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Avoidable bed days, 2024</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">US$ per bed day, 2010</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Cost a year, at least</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.iso3} className="border-b border-line">
                    <th scope="row" className="px-4 py-2 text-left font-medium">{c.name}</th>
                    <td className="px-4 py-2 text-right font-mono tnum">{num(c.avoidable_bed_days)}</td>
                    {c.cost.who ? (
                      <>
                        <td className="px-4 py-2 text-right font-mono tnum">{num(c.cost.who.per_day_low, 0)} to {num(c.cost.who.per_day_high, 0)}</td>
                        <td className="px-4 py-2 text-right font-mono tnum">{money(c.cost.who.low, 'USD')} to {money(c.cost.who.high, 'USD')}</td>
                      </>
                    ) : <td colSpan={2} className="px-4 py-2 text-right text-slate-500">Not published by WHO-CHOICE</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pt-3">
            <Formula>
              <p>Cost = avoidable bed days in 2024 at 85% occupancy, times cost per bed day. The UK uses NHS figures in pounds; every other system uses WHO-CHOICE in 2010 US dollars. Prices are not adjusted to 2024. The UK low figure is in 2017/18 prices and the high figure in 2025/26 prices, so the range brackets 2024. The WHO-CHOICE figures are in 2010 prices, and inflation since then is one more reason to read them as lower bounds.</p>
              <p>Source for other systems: <a className="link" href={w.costs.who.source.url}>{w.costs.who.source.name}</a>. {w.costs.who.source.note} WHO-CHOICE figures are model predictions, not observed costs, so treat any single country with care.</p>
            </Formula>
          </div>
          <p className="pt-3 text-foot italic text-muted">{SYNTHETIC_NOTICE} The bed days are simulated; the costs per bed day are published figures.</p>
        </div>
      </section>

      <div className="mt-16"><ConsumptionLedger row={uk} w={w} /></div>
      <NextStep href="/method/" label="Method and Data" text="The formulas, assumptions and checks behind every page." />
    </>
  )
}
