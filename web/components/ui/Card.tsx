import { cn } from '@/lib/cn'

export function Card({ className, children, as: As = 'section' }: { className?: string; children: React.ReactNode; as?: 'section' | 'div' | 'article' }) {
  return <As className={cn('rounded-card border border-line bg-surface p-6 shadow-card', className)}>{children}</As>
}
