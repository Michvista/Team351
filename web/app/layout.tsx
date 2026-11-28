import type { Metadata, Viewport } from 'next'
import { Martian_Mono, Schibsted_Grotesk } from 'next/font/google'
import localFont from 'next/font/local'
import { MotionProvider } from '@/components/motion/MotionProvider'
import { Guide } from '@/components/guide/Guide'
import { Footer } from '@/components/layout/Footer'
import { TopBar } from '@/components/layout/TopBar'
import { getData } from '@/lib/data'
import './globals.css'

// Zodiak (Indian Type Foundry, Fontshare, free for commercial use) for headlines,
// Schibsted Grotesk for text, Martian Mono for every figure the reader watches change.
const display = localFont({
  src: [{ path: './fonts/Zodiak-Variable.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-display', display: 'swap', fallback: ['Georgia', 'serif'],
})
const sans = Schibsted_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-sans', display: 'swap' })
const mono = Martian_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' })

// Accept the address with or without a scheme (Vercel settings often hold just the host).
const RAW_SITE = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://team351-allostat.vercel.app'
const SITE = /^https?:\/\//.test(RAW_SITE) ? RAW_SITE : `https://${RAW_SITE}`

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Allostat', template: '%s · Allostat' },
  description: 'How much strain each health system carried through the pandemic, why most never recovered, and how to win back capacity from people instead of procurement.',
  openGraph: { title: 'Allostat', description: 'Retain before you buy. A health system command centre built on the 10Alytics synthetic dataset.', images: ['/og.png'], type: 'website' },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  icons: { icon: '/icon.svg' },
}

export const viewport: Viewport = { themeColor: '#F6F4EF', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const countries = getData('summary').countries.map(({ iso3, name }) => ({ iso3, name }))
  return (
    <html lang="en-GB" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen">
        <MotionProvider>
          <TopBar countries={countries} />
          <main id="main" className="mx-auto max-w-page px-4 sm:px-6">{children}</main>
          <Footer />
          <Guide />
        </MotionProvider>
      </body>
    </html>
  )
}
