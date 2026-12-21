import type { Locale } from '@/i18n/locale'

/**
 * Overview public API language choice. Kept outside React state so switching
 * the admin UI locale (which remounts `[lang]`) does not reset the radios.
 * Starts unset: first open selects none, independent of UI or browser language.
 */
let selectedPublicApiLang: Locale | undefined

export function getOverviewPublicApiLang(): Locale | undefined {
  return selectedPublicApiLang
}

export function setOverviewPublicApiLang(lang: Locale | undefined): void {
  selectedPublicApiLang = lang
}

export function resetOverviewPublicApiLang(): void {
  selectedPublicApiLang = undefined
}
