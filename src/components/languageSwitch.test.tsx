import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LanguageSwitch from './languageSwitch'

const { pushMock, replaceMock, pathnameRef } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  pathnameRef: { current: '/en/overview' }
}))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock
  })
}))

const chooseLanguage = async (label: string) => {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: /English|繁體中文|简体中文/ }))
  await user.click(await screen.findByRole('menuitem', { name: label }))
}

describe('LanguageSwitch', () => {
  beforeEach(() => {
    pushMock.mockClear()
    replaceMock.mockClear()
    pathnameRef.current = '/en/overview'
    window.history.replaceState({}, '', '/en/overview')
  })

  afterEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('pushes a new history entry when switching language on overview', async () => {
    render(<LanguageSwitch />)

    await chooseLanguage('繁體中文')

    expect(pushMock).toHaveBeenCalledWith('/zh-HK/overview')
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('keeps the query string when switching language on other pages', async () => {
    pathnameRef.current = '/en/login'
    window.history.replaceState({}, '', '/en/login?next=/overview')
    render(<LanguageSwitch />)

    await chooseLanguage('简体中文')

    expect(pushMock).toHaveBeenCalledWith('/zh-CN/login?next=/overview')
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('replaces the current history entry when switching language on About This Site', async () => {
    pathnameRef.current = '/en/about-this-site'
    window.history.replaceState({}, '', '/en/about-this-site')
    render(<LanguageSwitch />)

    await chooseLanguage('繁體中文')

    expect(replaceMock).toHaveBeenCalledWith('/zh-HK/about-this-site')
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('replaces history on an alias About This Site path and keeps the query string', async () => {
    pathnameRef.current = '/zh_hk/about-this-site'
    window.history.replaceState({}, '', '/zh_hk/about-this-site?from=header')
    render(<LanguageSwitch />)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /繁體中文/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'English' }))

    expect(replaceMock).toHaveBeenCalledWith('/en/about-this-site?from=header')
    expect(pushMock).not.toHaveBeenCalled()
  })
})
