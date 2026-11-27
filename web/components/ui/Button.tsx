import Link from 'next/link'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary'
const styles: Record<Variant, string> = {
  primary: 'bg-teal-500 text-white hover:bg-teal-700',
  secondary: 'border border-line bg-surface text-ink-500 hover:bg-paper',
}
const base = 'inline-flex h-11 items-center gap-2 rounded-control px-4 text-[15px] font-semibold transition-colors'

export function ButtonLink({ href, variant = 'primary', children, className }: { href: string; variant?: Variant; children: React.ReactNode; className?: string }) {
  return <Link href={href} className={cn(base, styles[variant], className)}>{children}</Link>
}

export function Button({ variant = 'primary', className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={cn(base, styles[variant], className)} {...rest} />
}
