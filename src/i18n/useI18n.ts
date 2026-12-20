'use client'

import { usePathname } from 'next/navigation'
import { fill } from '@/i18n/fill'
import { localeFromPathname, localeHref, type Locale } from '@/i18n/locale'
import { localizeKnown, messagesFor, type Messages } from '@/i18n/messages'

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

  return {
    locale,
    pathname,
    t,
    href: (path: string) => localeHref(locale, path),
    fill,
    localizeKnown: (message: string) => localizeKnown(message, locale)
  }
}
