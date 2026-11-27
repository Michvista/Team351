/** Recharts tooltip body in the house style: Ink background, white 13px text, 8px radius. */
export function TipBox({ title, rows }: { title: string; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="rounded-tip bg-ink-500 px-3 py-2 text-tip text-white shadow-card">
      <p className="font-semibold">{title}</p>
      <dl className="mt-1 space-y-0.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-1.5 text-ink-100">
              {r.color ? <span className="h-2 w-2 rounded-full" style={{ background: r.color }} aria-hidden /> : null}
              {r.label}
            </dt>
            <dd className="font-mono tnum">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
