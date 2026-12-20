export const LOCALES = ['en', 'zh-HK', 'zh-CN'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

/** Button and menu text for each UI language. These names stay the same in every locale. */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  'zh-HK': '繁體中文',
  'zh-CN': '简体中文'
}

const CANONICAL_BY_NORMALIZED: Record<string, Locale> = {
  en: 'en',
  'zh-hk': 'zh-HK',
  'zh-cn': 'zh-CN'
}

/**
 * Loose match for a path segment: case-insensitive, and `_` is treated as `-`.
 * `zh` and `zh-tw` are not locales.
 */
export function canonicalizeLocale(segment: string | undefined | null): Locale | null {
  if (!segment) return null
  const normalized = segment.trim().replace(/_/g, '-').toLowerCase()
  return CANONICAL_BY_NORMALIZED[normalized] ?? null
}

export function firstPathSegment(pathname: string): string {
  return pathname.split('/')[1] ?? ''
}

/** Drop a leading locale segment. Alias segments are removed; the rest of the path stays. */
export function stripLocale(pathname: string): string {
  const parts = pathname.split('/')
  if (!canonicalizeLocale(parts[1] ?? '')) return pathname || '/'
  const rest = parts.slice(2).join('/')
  return rest ? `/${rest}` : '/'
}

export function localeFromPathname(pathname: string | null | undefined): Locale {
  if (!pathname) return DEFAULT_LOCALE
  return canonicalizeLocale(firstPathSegment(pathname)) ?? DEFAULT_LOCALE
}

export function localeHref(locale: Locale, path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (normalized === '/') return `/${locale}`
  return `/${locale}${normalized}`
}

/** Replace only the language segment. The new segment is always the canonical locale. */
export function replaceLocaleInPath(pathname: string, locale: Locale): string {
  const parts = pathname.split('/')
  if (canonicalizeLocale(parts[1] ?? '')) {
    parts[1] = locale
    return parts.join('/') || `/${locale}`
  }
  return localeHref(locale, pathname || '/')
}

export function isLoginPath(pathname: string): boolean {
  return stripLocale(pathname) === '/login'
}

export function loginPathFor(pathname: string): string {
  return localeHref(localeFromPathname(pathname), '/login')
}

/** Content-language field titles keep the English prefix and a parenthetical language name. These stay the same in every UI locale. */
export function contentLanguageLabel(englishLabel: string, code: 'zh-HK' | 'zh-CN'): string {
  return `${englishLabel} (${LOCALE_LABELS[code]})`
}
