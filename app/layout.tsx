import type { Metadata, Viewport } from 'next'
import { Mukta } from 'next/font/google'
import type { ReactNode } from 'react'
import { LangProvider } from '@/components/lang'
import { Shell } from '@/components/shell'
import './globals.css'

const mukta = Mukta({ subsets: ['latin', 'devanagari'], weight: ['400', '600', '800'], display: 'swap' })

export const metadata: Metadata = {
  metadataBase: process.env.AMPLIFY_APP_URL ? new URL(process.env.AMPLIFY_APP_URL) : undefined,
  title: 'Wahi Vaada · Is the contract the same as the promise?',
  description: 'Going abroad for work? Save what the agent promised. Photograph the contract. See what changed before you sign. Free, in Hindi and English, no account.',
}
export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1 }

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className={mukta.className}><LangProvider><Shell>{children}</Shell></LangProvider></body></html>
}
