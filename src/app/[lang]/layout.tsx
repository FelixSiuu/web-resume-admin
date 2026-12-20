import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import '../globals.css'
import QueryProvider from '@/components/providers/QueryProvider'
import { canonicalizeLocale, DEFAULT_LOCALE } from '@/i18n/locale'
import { messagesFor } from '@/i18n/messages'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
})

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const t = messagesFor(canonicalizeLocale(lang) ?? DEFAULT_LOCALE)
  return {
    title: t.meta.title,
    description: t.meta.description
  }
}

export default async function LangLayout({
  children,
  params
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ lang: string }>
}>) {
  const { lang } = await params
  const locale = canonicalizeLocale(lang) ?? DEFAULT_LOCALE

  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  )
}
