import { describe, expect, it } from 'vitest'
import {
  canonicalizeLocale,
  contentLanguageLabel,
  isLoginPath,
  localeFromPathname,
  loginPathFor,
  replaceLocaleInPath,
  stripLocale
} from './locale'

describe('canonicalizeLocale', () => {
  it('maps loose aliases onto the three canonical locales', () => {
    expect(canonicalizeLocale('en')).toBe('en')
    expect(canonicalizeLocale('EN')).toBe('en')
    expect(canonicalizeLocale('zh-HK')).toBe('zh-HK')
    expect(canonicalizeLocale('zh-hk')).toBe('zh-HK')
    expect(canonicalizeLocale('zh_hk')).toBe('zh-HK')
    expect(canonicalizeLocale('ZH_HK')).toBe('zh-HK')
    expect(canonicalizeLocale('zh-CN')).toBe('zh-CN')
    expect(canonicalizeLocale('zh_cn')).toBe('zh-CN')
    expect(canonicalizeLocale('zh-cn')).toBe('zh-CN')
  })

  it('rejects prefixes that are not one of the three locales', () => {
    expect(canonicalizeLocale('fr')).toBeNull()
    expect(canonicalizeLocale('zh')).toBeNull()
    expect(canonicalizeLocale('zh_tw')).toBeNull()
    expect(canonicalizeLocale('zh-TW')).toBeNull()
    expect(canonicalizeLocale('')).toBeNull()
  })
})

describe('path locale helpers', () => {
  it('strips alias prefixes and keeps the rest of the path', () => {
    expect(stripLocale('/zh_hk/reset-password')).toBe('/reset-password')
    expect(stripLocale('/ZH-hk/overview/projects/new')).toBe('/overview/projects/new')
    expect(stripLocale('/overview')).toBe('/overview')
  })

  it('replaces only the language segment and writes the canonical prefix', () => {
    expect(replaceLocaleInPath('/en/reset-password', 'zh-HK')).toBe('/zh-HK/reset-password')
    expect(replaceLocaleInPath('/zh_hk/reset-password', 'zh-CN')).toBe('/zh-CN/reset-password')
    expect(replaceLocaleInPath('/ZH_HK/overview/projects/demo', 'en')).toBe('/en/overview/projects/demo')
  })

  it('keeps login redirects on the current canonical locale', () => {
    expect(loginPathFor('/zh-HK/overview')).toBe('/zh-HK/login')
    expect(loginPathFor('/zh_hk/overview')).toBe('/zh-HK/login')
    expect(loginPathFor('/forgot-password')).toBe('/en/login')
    expect(isLoginPath('/zh-HK/login')).toBe(true)
    expect(isLoginPath('/ZH_HK/login')).toBe(true)
    expect(isLoginPath('/login')).toBe(true)
    expect(isLoginPath('/zh-HK/overview')).toBe(false)
    expect(localeFromPathname('/zh_cn/login')).toBe('zh-CN')
  })
})

describe('contentLanguageLabel', () => {
  it('keeps the English prefix and uses the language name in every UI locale', () => {
    expect(contentLanguageLabel('paragraph', 'zh-HK')).toBe('paragraph (繁體中文)')
    expect(contentLanguageLabel('paragraph', 'zh-CN')).toBe('paragraph (简体中文)')
    expect(contentLanguageLabel('Caption', 'zh-HK')).toBe('Caption (繁體中文)')
    expect(contentLanguageLabel('job title', 'zh-CN')).toBe('job title (简体中文)')
  })
})
