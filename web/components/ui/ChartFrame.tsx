import { cn } from '@/lib/cn'

export const SYNTHETIC_NOTICE = 'Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence.'

/**
 * A figure set on the page like a newspaper chart: an ink rule across the top, the question as the
 * title, the measure and period underneath, then the chart and the source line. No box, no shadow.
 */
export function ChartFrame({
  title, subtitle, children, note, actions, className,
}: { title: string; subtitle: string; children: React.ReactNode; note?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <figure className={cn('min-w-0 border-t-2 border-ink-500 pt-4', className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <figcaption className="max-w-2xl">
          <h3 className="text-h3 text-ink-500">{title}</h3>
          <p className="mt-1 text-small text-slate-500">{subtitle}</p>
        </figcaption>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="mt-5">{children}</div>
      {note ? <div className="mt-4">{note}</div> : null}
      <p className="mt-4 text-foot italic text-muted">{SYNTHETIC_NOTICE}</p>
    </figure>
  )
}
