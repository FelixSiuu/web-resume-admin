'use client'

import { useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { fill } from '@/i18n/fill'
import { localeFromPathname, localeHref, type Locale } from '@/i18n/locale'
import { localizeKnown as localizeKnownMessage, messagesFor, type Messages } from '@/i18n/messages'

export function useI18n(): {
  locale: Locale
  pathname: string
  t: Messages
  href: (path: string) => string
  fill: typeof fill
  localizeKnown: (message: string) => string
} {
  const pathname = usePathname() || '/'
  const locale = localeFromPathname(pathname)
  const t = messagesFor(locale)
  const href = useCallback((path: string) => localeHref(locale, path), [locale])
  const localizeKnown = useCallback((message: string) => localizeKnownMessage(message, locale), [locale])

  return {
    locale,
    pathname,
    t,
    href,
    fill,
    localizeKnown
  }
}
