import { cn } from '@/lib/cn'

export const SYNTHETIC_NOTICE = 'Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence.'

/**
 * Every chart in the app goes through this frame so each one has
 * a question as its title, the measure and period underneath, and the synthetic footer.
 * The short ink rule above the title marks where a chart starts.
 */
export function ChartFrame({
  title, subtitle, children, note, actions, className,
}: { title: string; subtitle: string; children: React.ReactNode; note?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <figure className={cn('min-w-0 rounded-card border border-line bg-surface p-4 shadow-card sm:p-6', className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <figcaption className="max-w-2xl">
          <span className="mb-3 block h-1 w-8 bg-ink-500" aria-hidden />
          <h3 className="text-h3 text-ink-500">{title}</h3>
          <p className="mt-1 text-small text-slate-500">{subtitle}</p>
        </figcaption>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6">{children}</div>
      {note ? <div className="mt-4">{note}</div> : null}
      <p className="mt-4 border-t border-line pt-3 text-foot italic text-muted">{SYNTHETIC_NOTICE}</p>
    </figure>
  )
}
