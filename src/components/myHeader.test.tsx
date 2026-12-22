import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MyHeader from './myHeader'

const pushMock = vi.fn()
const replaceMock = vi.fn()
const clearAuthSessionMock = vi.fn()
const logoutMock = vi.fn()
const clearQueryClientMock = vi.fn()

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/overview',
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock
  })
}))

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    clear: clearQueryClientMock
  })
}))

vi.mock('@/services/auth-session', () => ({
  clearAuthSession: () => clearAuthSessionMock()
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector?: (state: { user: { username: string } | null }) => unknown) => {
    const state = { user: { username: 'felix' } }
    return typeof selector === 'function' ? selector(state) : state
  }
}))

vi.mock('@/services/user.service', () => ({
  userService: {
    logout: (...args: unknown[]) => logoutMock(...args)
  }
}))

describe('MyHeader', () => {
  beforeEach(() => {
    pushMock.mockClear()
    replaceMock.mockClear()
    clearAuthSessionMock.mockClear()
    logoutMock.mockClear()
    clearQueryClientMock.mockClear()
  })

  it('shows current username linking to account', () => {
    render(<MyHeader />)
    const accountLink = screen.getByRole('link', { name: 'Hi, felix' })
    expect(accountLink).toBeInTheDocument()
    expect(accountLink).toHaveAttribute('href', '/en/overview/account')
  })

  it('places About This Site after the greeting and before the language switch', () => {
    render(<MyHeader />)
    const aboutLink = screen.getByRole('link', { name: /About This Site/ })
    expect(aboutLink).toHaveAttribute('href', '/en/about-this-site')

    const greeting = screen.getByRole('link', { name: 'Hi, felix' })
    const language = screen.getByRole('button', { name: /English/ })
    expect(greeting.compareDocumentPosition(aboutLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(aboutLink.compareDocumentPosition(language) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows About This Site with an info icon on logged-out pages, left of the language switch', () => {
    render(<MyHeader showAccountActions={false} />)

    expect(screen.queryByRole('link', { name: 'Hi, felix' })).not.toBeInTheDocument()
    const aboutLink = screen.getByRole('link', { name: /About This Site/ })
    expect(aboutLink).toHaveAttribute('href', '/en/about-this-site')
    expect(aboutLink.querySelector('.anticon-info-circle')).not.toBeNull()

    const language = screen.getByRole('button', { name: /English/ })
    expect(aboutLink.compareDocumentPosition(language) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('pushes a new history entry when switching language on overview', async () => {
    const user = userEvent.setup()
    render(<MyHeader />)

    await user.click(screen.getByRole('button', { name: /English/ }))
    await user.click(await screen.findByRole('menuitem', { name: '繁體中文' }))

    expect(pushMock).toHaveBeenCalledWith('/zh-HK/overview')
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('calls logout API then clears session and navigates to login', async () => {
    logoutMock.mockResolvedValueOnce({ isSuccess: true, code: 'OK', message: 'ok', data: null })

    const user = userEvent.setup()
    render(<MyHeader />)
    await user.click(screen.getByRole('button', { name: /logout/i }))

    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledTimes(1)
      expect(clearQueryClientMock).toHaveBeenCalledTimes(1)
      expect(clearAuthSessionMock).toHaveBeenCalledTimes(1)
      expect(pushMock).toHaveBeenCalledWith('/en/login')
    })
  })

  it('still clears session and navigates when logout API fails', async () => {
    logoutMock.mockRejectedValueOnce(new Error('logout failed'))

    const user = userEvent.setup()
    render(<MyHeader />)
    await user.click(screen.getByRole('button', { name: /logout/i }))

    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledTimes(1)
      expect(clearQueryClientMock).toHaveBeenCalledTimes(1)
      expect(clearAuthSessionMock).toHaveBeenCalledTimes(1)
      expect(pushMock).toHaveBeenCalledWith('/en/login')
    })
  })
})
