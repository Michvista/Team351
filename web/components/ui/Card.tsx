import { cn } from '@/lib/cn'

/** A plain white plate with a hairline border. Used only for controls and tools, not for every idea. */
export function Card({ className, children, as: As = 'section' }: { className?: string; children: React.ReactNode; as?: 'section' | 'div' | 'article' }) {
  return <As className={cn('rounded-card border border-line bg-surface p-5 sm:p-6', className)}>{children}</As>
}
