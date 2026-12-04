import { describe, expect, it } from 'vitest'
import { resolveSelectedKey } from './mySider'

describe('resolveSelectedKey', () => {
  it('selects Overview only on the exact /overview path', () => {
    expect(resolveSelectedKey('/overview')).toBe('/overview')
  })

  it('selects the longest editor route under /overview', () => {
    expect(resolveSelectedKey('/overview/aboutme')).toBe('/overview/aboutme')
    expect(resolveSelectedKey('/overview/projects')).toBe('/overview/projects')
    expect(resolveSelectedKey('/overview/projects/new')).toBe('/overview/projects')
  })
})
