import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useI18n } from './useI18n'

const pathnameRef = vi.hoisted(() => ({ current: '/zh-HK/overview/export-pdf' }))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current
}))

describe('useI18n', () => {
  beforeEach(() => {
    pathnameRef.current = '/zh-HK/overview/export-pdf'
  })

  it('keeps href and localizeKnown stable while the locale stays the same', () => {
    const seen: Array<{ href: (path: string) => string; localizeKnown: (message: string) => string }> = []

    function Probe() {
      const { href, localizeKnown } = useI18n()
      seen.push({ href, localizeKnown })
      return null
    }

    const { rerender } = render(<Probe />)
    rerender(<Probe />)

    expect(seen).toHaveLength(2)
    expect(seen[1].href).toBe(seen[0].href)
    expect(seen[1].localizeKnown).toBe(seen[0].localizeKnown)
    expect(seen[0].href('/overview')).toBe('/zh-HK/overview')
    expect(seen[0].localizeKnown('Resume Preview')).toBe('履歷預覽')
  })

  it('updates href and localizeKnown when the locale changes', () => {
    const seen: Array<{ href: (path: string) => string; localizeKnown: (message: string) => string }> = []

    function Probe() {
      const { href, localizeKnown } = useI18n()
      seen.push({ href, localizeKnown })
      return null
    }

    const { rerender } = render(<Probe />)
    pathnameRef.current = '/en/overview/export-pdf'
    rerender(<Probe />)

    expect(seen).toHaveLength(2)
    expect(seen[1].href).not.toBe(seen[0].href)
    expect(seen[1].localizeKnown).not.toBe(seen[0].localizeKnown)
    expect(seen[1].href('/overview')).toBe('/en/overview')
    expect(seen[1].localizeKnown('Resume Preview')).toBe('Resume Preview')
  })
})
