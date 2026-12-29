import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MyHeader from './myHeader'

const pushMock = vi.fn()
const replaceMock = vi.fn()
const clearAuthSessionMock = vi.fn()
const logoutMock = vi.fn()
const clearQueryClientMock = vi.fn()
const authState = vi.hoisted(() => ({
  user: { username: 'felix' } as { username: string } | null
}))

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
    const state = { user: authState.user }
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
    authState.user = { username: 'felix' }
  })

  it('shows current username linking to overview', () => {
    render(<MyHeader />)
    const overviewLink = screen.getByRole('link', { name: 'Hi, felix' })
    expect(overviewLink).toBeInTheDocument()
    expect(overviewLink).toHaveAttribute('href', '/en/overview')
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument()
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

  it('hides greeting and Logout when auth-user has no username', () => {
    authState.user = null
    render(<MyHeader />)

    expect(screen.queryByRole('link', { name: 'Hi, felix' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument()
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
