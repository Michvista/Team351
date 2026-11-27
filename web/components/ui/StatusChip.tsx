import { RecoveredIcon, RecoveringIcon, StalledIcon, WorseIcon } from '@/components/icons'
import type { Status, Tier } from '@/lib/types'
import { cn } from '@/lib/cn'

// Colour is never the only signal: every chip carries an icon and the written word.
const STATUS = {
  recovered: { label: 'Recovered', Icon: RecoveredIcon, cls: 'bg-sage-50 text-sage-700', icon: 'text-sage-500' },
  recovering: { label: 'Recovering', Icon: RecoveringIcon, cls: 'bg-amber-50 text-amber-700', icon: 'text-amber-500' },
  stalled: { label: 'Stalled', Icon: StalledIcon, cls: 'bg-coral-50 text-coral-700', icon: 'text-coral-500' },
  worse: { label: 'Worse than peak', Icon: WorseIcon, cls: 'bg-coral-100 text-coral-900', icon: 'text-coral-700' },
} as const

export function StatusChip({ status, className }: { status: Status; className?: string }) {
  const s = STATUS[status]
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-small font-medium', s.cls, className)}>
      <s.Icon size={14} className={s.icon} />
      {s.label}
    </span>
  )
}

export const statusLabel = (s: Status) => STATUS[s].label

const TIER = {
  high: { label: 'High', cls: 'bg-coral-50 text-coral-700', dot: 'bg-coral-500' },
  elevated: { label: 'Elevated', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  contained: { label: 'Contained', cls: 'bg-teal-50 text-teal-700', dot: 'bg-teal-500' },
} as const

export function TierChip({ tier }: { tier: Tier }) {
  const t = TIER[tier]
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-small font-medium', t.cls)}>
      <span className={cn('h-2 w-2 rounded-full', t.dot)} aria-hidden />
      {t.label}
    </span>
  )
}
