import type { Metadata } from 'next'
import { NextStep, PageHeader } from '@/components/layout/PageHeader'
import { getData } from '@/lib/data'
import { FrontierView } from './FrontierView'

export const metadata: Metadata = { title: 'Efficiency Frontier', description: 'Who gets the most care from their spending, staff and beds, and where inputs sit idle.' }

export default function FrontierPage() {
  const f = getData('frontier')
  const hi = f.countries.filter((c) => c.income_group === 'High income')
  const best = hi.filter((c) => c.score >= 0.999).map((c) => c.name)
  const gbr = f.countries.find((c) => c.iso3 === 'GBR')!
  // High spenders that sit far from the frontier: top six spenders per person scoring under 0.4.
  const costly = [...f.countries].sort((a, b) => b.spend - a.spend).slice(0, 6).filter((c) => c.score < 0.4)
  return (
    <>
      <PageHeader
        eyebrow="Efficiency Frontier"
        finding={<>{f.efficient_global} of 32 systems deliver the most care for what they put in. The United Kingdom could match its 2024 results with {Math.round((1 - gbr.score) * 100)}% less of each input.</>}
        lede={<>Inputs are spend per person and doctors, nurses and beds per 1,000; the output is a combined care score. Among high income systems, {best.join(' and ')} are on the frontier. {costly.length ? <> {costly.map((c) => `${c.name} (${c.score.toFixed(2)})`).join(' and ')}, among the six highest spenders, score in the bottom third.</> : null}</>}
      />
      <FrontierView f={f} />
      <NextStep href="/waste/" label="Hidden Waste" text="Bed days lost to readmissions and long stays." />
    </>
  )
}
