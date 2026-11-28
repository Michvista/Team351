/** The working behind a number, one tap away. Reads like a footnote: a text link that opens a ruled note. */
export function Formula({ label = 'How this is measured', children }: { label?: string; children: React.ReactNode }) {
  return (
    <details className="group text-small text-ink-500">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-medium text-teal-500 underline decoration-teal-200 underline-offset-4 hover:decoration-teal-500 [&::-webkit-details-marker]:hidden">
        {label}
        <span className="font-mono text-[11px] transition-transform group-open:rotate-90" aria-hidden>&#9656;</span>
      </summary>
      <div className="mt-3 max-w-3xl space-y-2 border-l border-ink-200 pl-4 leading-relaxed text-slate-700 [&_code]:font-mono [&_code]:text-[13px]">{children}</div>
    </details>
  )
}
