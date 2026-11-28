import Link from 'next/link'

/**
 * Page opening: a running head naming the page, then the finding with its number, then one
 * paragraph of context. Left aligned and short, like the top of a report section.
 */
export function PageHeader({ eyebrow, finding, lede }: { eyebrow: string; Icon?: unknown; finding: React.ReactNode; lede?: React.ReactNode }) {
  return (
    <header className="max-w-3xl pb-10 pt-10 md:pt-14">
      <p className="text-small font-medium text-teal-500">{eyebrow}</p>
      <h1 className="finding mt-3">{finding}</h1>
      {lede ? <p className="mt-4 text-body text-slate-700 md:text-[17px] md:leading-relaxed">{lede}</p> : null}
    </header>
  )
}

export function Section({ title, kicker, children, id }: { title?: string; kicker?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="mt-16 first:mt-0">
      {title ? (
        <h2 className="mb-6 max-w-3xl font-display text-h2 text-ink-500">
          {title}
          {kicker ? <span className="sr-only"> ({kicker})</span> : null}
        </h2>
      ) : null}
      {children}
    </section>
  )
}

/** A plain closing line pointing to the next page. */
export function NextStep({ href, label, text }: { href: string; label: string; text: string }) {
  return (
    <p className="mt-20 border-t border-line pt-5 text-small text-slate-500">
      Next: <Link href={href} className="link font-medium">{label}</Link>. {text}
    </p>
  )
}
