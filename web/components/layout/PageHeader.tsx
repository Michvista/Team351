/** Every page opens with a finding, not a title: eyebrow names the page, the headline says what the data shows. */
export function PageHeader({ eyebrow, Icon, finding, lede }: { eyebrow: string; Icon?: React.ComponentType<{ size?: number; className?: string }>; finding: React.ReactNode; lede?: React.ReactNode }) {
  return (
    <header className="max-w-4xl pb-8 pt-10 md:pt-16">
      <p className="eyebrow flex items-center gap-2">{Icon ? <Icon size={16} className="text-teal-500" /> : null}{eyebrow}</p>
      <h1 className="finding mt-4">{finding}</h1>
      {lede ? <p className="mt-5 max-w-2xl text-body text-slate-700 md:text-[18px] md:leading-relaxed">{lede}</p> : null}
    </header>
  )
}

export function Section({ title, kicker, children, id }: { title?: string; kicker?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="mt-12 first:mt-0">
      {title ? (
        <div className="mb-6 max-w-3xl">
          {kicker ? <p className="eyebrow">{kicker}</p> : null}
          <h2 className="mt-2 font-display text-h2 text-ink-500">{title}</h2>
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function NextStep({ href, label, text }: { href: string; label: string; text: string }) {
  return (
    <a href={href} className="group mt-16 flex flex-col gap-2 rounded-card border border-line bg-surface p-6 shadow-card transition-colors hover:border-teal-200 sm:flex-row sm:items-center sm:justify-between">
      <span>
        <span className="eyebrow">Next</span>
        <span className="mt-1 block font-display text-h2 text-ink-500">{label}</span>
        <span className="mt-1 block text-small text-slate-500">{text}</span>
      </span>
      <span className="font-mono text-h3 text-teal-500 transition-transform group-hover:translate-x-1" aria-hidden>&rarr;</span>
    </a>
  )
}
