import { PulseIcon } from '@/components/icons'
import { ButtonLink } from '@/components/ui/Button'

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl py-24 text-center">
      <svg viewBox="0 0 240 48" className="mx-auto h-12 w-60 text-coral-500" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden>
        <path d="M2 24h70l8-14 10 28 8-14h140" />
      </svg>
      <p className="eyebrow mt-8 flex items-center justify-center gap-2"><PulseIcon size={16} />Page not found</p>
      <h1 className="mt-4 font-display text-h1">This page flatlined.</h1>
      <p className="mt-3 text-slate-700">The address may be mistyped, or the page has moved. Every finding starts from the front door.</p>
      <div className="mt-8 flex justify-center gap-3"><ButtonLink href="/">Back to the front door</ButtonLink><ButtonLink href="/method/" variant="secondary">Method and data</ButtonLink></div>
    </section>
  )
}
