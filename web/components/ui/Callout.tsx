import { cn } from '@/lib/cn'

const tones = { teal: 'bg-teal-50 text-teal-700', coral: 'bg-coral-50 text-coral-700', amber: 'bg-amber-50 text-amber-700' }

/** A tinted note. The label runs into the text, the way a printed caution does. */
export function Callout({ tone = 'teal', title, children, className }: { tone?: keyof typeof tones; title?: string; children: React.ReactNode; className?: string }) {
  return (
    <aside className={cn('rounded-card px-4 py-3 text-small leading-relaxed', tones[tone], className)}>
      {title ? <strong className="font-semibold">{title}. </strong> : null}
      {children}
    </aside>
  )
}
