import { headers } from 'next/headers'
import { canonicalizeLocale, DEFAULT_LOCALE } from '@/i18n/locale'
import { messagesFor } from '@/i18n/messages'

export default async function AdminNotFound() {
  const headerStore = await headers()
  const t = messagesFor(canonicalizeLocale(headerStore.get('x-locale')) ?? DEFAULT_LOCALE)

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <h1 className="text-2xl font-semibold">{t.notFound.title}</h1>
    </main>
  )
}
