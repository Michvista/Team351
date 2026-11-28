import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="max-w-xl py-24">
      <p className="text-small font-medium text-teal-500">404</p>
      <h1 className="finding mt-3">There is no page at this address.</h1>
      <p className="mt-4 text-slate-700">It may be mistyped, or it may have moved. Country briefs live at /brief/ followed by the three letter country code, for example <Link className="link" href="/brief/gbr/">/brief/gbr</Link>.</p>
      <p className="mt-6 text-small"><Link className="link font-medium" href="/">Go to the front page</Link></p>
    </section>
  )
}
