import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MySider, { resolveSelectedKey } from './mySider'

const pathnameRef = vi.hoisted(() => ({ current: '/en/overview' }))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({
    push: vi.fn()
  })
}))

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

describe('MySider working experience label', () => {
  beforeEach(() => {
    pathnameRef.current = '/en/overview'
  })

  it('shows Working Exp in the English UI', () => {
    pathnameRef.current = '/en/overview'
    render(<MySider />)
    expect(screen.getByText('Working Exp')).toBeInTheDocument()
    expect(screen.getByText('Overview')).toBeInTheDocument()
  })

  it('shows 工作經驗 in the Traditional Chinese UI', () => {
    pathnameRef.current = '/zh-HK/overview'
    render(<MySider />)
    expect(screen.getByText('工作經驗')).toBeInTheDocument()
    expect(screen.getByText('總覽')).toBeInTheDocument()
    expect(screen.queryByText('Working Exp')).not.toBeInTheDocument()
  })

  it('shows 工作经验 in the Simplified Chinese UI', () => {
    pathnameRef.current = '/zh-CN/overview'
    render(<MySider />)
    expect(screen.getByText('工作经验')).toBeInTheDocument()
    expect(screen.getByText('概览')).toBeInTheDocument()
    expect(screen.queryByText('Working Exp')).not.toBeInTheDocument()
  })
})
