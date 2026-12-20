import { canonicalizeLocale, DEFAULT_LOCALE, type Locale } from '@/i18n/locale'
import { en } from './en'
import zhCN from './zh-CN'
import zhHK from './zh-HK'
import type { Messages } from './types'

export type { Messages } from './types'

export const dictionaries: Record<Locale, Messages> = {
  en,
  'zh-HK': zhHK,
  'zh-CN': zhCN
}

export function messagesFor(locale: Locale): Messages {
  return dictionaries[locale]
}

export function messagesForSegment(segment: string): Messages {
  return messagesFor(canonicalizeLocale(segment) ?? DEFAULT_LOCALE)
}

const knownCache = new Map<Locale, Map<string, string>>()

const collect = (source: unknown, target: unknown, map: Map<string, string>) => {
  if (typeof source === 'string' && typeof target === 'string') {
    map.set(source, target)
    return
  }

  if (!source || !target || typeof source !== 'object' || typeof target !== 'object') return

  for (const key of Object.keys(source)) {
    collect((source as Record<string, unknown>)[key], (target as Record<string, unknown>)[key], map)
  }
}

/** Translate a known English UI string. Backend messages that are not in the dictionary stay as returned. */
export function localizeKnown(message: string, locale: Locale): string {
  let map = knownCache.get(locale)
  if (!map) {
    map = new Map()
    collect(en, dictionaries[locale], map)
    knownCache.set(locale, map)
  }
  return map.get(message) ?? message
}
