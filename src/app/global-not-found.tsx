import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { Geist, Geist_Mono } from 'next/font/google'
import { canonicalizeLocale, DEFAULT_LOCALE } from '@/i18n/locale'
import { messagesFor } from '@/i18n/messages'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
})

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers()
  const locale = canonicalizeLocale(headerStore.get('x-locale')) ?? DEFAULT_LOCALE
  return { title: messagesFor(locale).notFound.title }
}

export default async function GlobalNotFound() {
  const headerStore = await headers()
  const locale = canonicalizeLocale(headerStore.get('x-locale')) ?? DEFAULT_LOCALE
  const t = messagesFor(locale)

  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <main className="flex flex-1 items-center justify-center p-8">
          <h1 className="text-2xl font-semibold">{t.notFound.title}</h1>
        </main>
      </body>
    </html>
  )
}
