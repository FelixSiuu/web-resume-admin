import { describe, expect, it } from 'vitest'
import { resolveSelectedKey } from './mySider'

describe('resolveSelectedKey', () => {
  it('selects Overview only on the exact overview path and keeps the canonical locale', () => {
    expect(resolveSelectedKey('/en/overview')).toBe('/en/overview')
    expect(resolveSelectedKey('/zh_hk/overview')).toBe('/zh-HK/overview')
  })

  it('selects the longest editor route under overview', () => {
    expect(resolveSelectedKey('/en/overview/aboutme')).toBe('/en/overview/aboutme')
    expect(resolveSelectedKey('/zh-HK/overview/projects')).toBe('/zh-HK/overview/projects')
    expect(resolveSelectedKey('/ZH_HK/overview/projects/new')).toBe('/zh-HK/overview/projects')
  })
})
