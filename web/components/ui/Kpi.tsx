import Link from 'next/link'
import { cn } from '@/lib/cn'

type Tone = 'coral' | 'amber' | 'sage' | 'teal' | 'ink'
const rule: Record<Tone, string> = {
  coral: 'before:bg-coral-500', amber: 'before:bg-amber-500', sage: 'before:bg-sage-500', teal: 'before:bg-teal-500', ink: 'before:bg-ink-500',
}

/** KPI tile: eyebrow, mono number, one line of context, optional left rule in the meaning colour. */
export function Kpi({ label, value, unit, context, tone, href }: { label: string; value: string; unit?: string; context: string; tone?: Tone; href?: string }) {
  const body = (
    <>
      <p className="eyebrow">{label}</p>
      <p className="mt-3 font-mono text-kpi tnum text-ink-500">
        {value}
        {unit ? <span className="ml-1 text-h3 font-normal text-slate-500">{unit}</span> : null}
      </p>
      <p className="mt-3 text-small text-slate-500">{context}</p>
    </>
  )
  const cls = cn(
    'relative block overflow-hidden rounded-card border border-line bg-surface p-6 shadow-card',
    tone && 'before:absolute before:inset-y-0 before:left-0 before:w-1',
    tone && rule[tone],
  )
  return href ? (
    <Link href={href} className={cn(cls, 'transition-colors hover:border-teal-200')}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}
