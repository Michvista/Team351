import { InfoIcon, RiskIcon } from '@/components/icons'
import { cn } from '@/lib/cn'

const tones = {
  teal: { box: 'bg-teal-50 border-teal-500 text-teal-700', Icon: InfoIcon },
  coral: { box: 'bg-coral-50 border-coral-500 text-coral-700', Icon: RiskIcon },
  amber: { box: 'bg-amber-50 border-amber-500 text-amber-700', Icon: RiskIcon },
}

export function Callout({ tone = 'teal', title, children, className }: { tone?: keyof typeof tones; title?: string; children: React.ReactNode; className?: string }) {
  const t = tones[tone]
  return (
    <aside className={cn('flex gap-3 rounded-r-control border-l-4 p-4 text-small', t.box, className)}>
      <t.Icon size={18} className="mt-0.5 shrink-0" />
      <div>
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? 'mt-1' : ''}>{children}</div>
      </div>
    </aside>
  )
}
