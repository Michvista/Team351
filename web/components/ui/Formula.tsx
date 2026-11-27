/** The working behind a number, one tap away. Native details element: keyboard and screen reader friendly with no script. */
export function Formula({ label = 'How this is measured', children }: { label?: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-control bg-sunken text-small text-ink-500">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-medium text-teal-500 [&::-webkit-details-marker]:hidden">
        <span className="font-mono text-foot transition-transform group-open:rotate-90" aria-hidden>&#9656;</span>
        {label}
      </summary>
      <div className="space-y-2 px-4 pb-4 leading-relaxed [&_code]:font-mono [&_code]:text-[13px]">{children}</div>
    </details>
  )
}
