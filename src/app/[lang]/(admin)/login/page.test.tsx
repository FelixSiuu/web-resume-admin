import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { messagesFor } from '@/i18n/messages'
import Login from './page'

const { pushMock, setUserMock, setXsrfTokenMock, loginMock, refreshCaptchaMock, clearQueryClientMock, pathnameRef } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  setUserMock: vi.fn(),
  setXsrfTokenMock: vi.fn(),
  loginMock: vi.fn(),
  refreshCaptchaMock: vi.fn(),
  clearQueryClientMock: vi.fn(),
  pathnameRef: { current: '/en/login' }
}))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({
    push: pushMock
  })
}))

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    clear: clearQueryClientMock
  })
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (
    selector: (state: { setUser: typeof setUserMock; setXsrfToken: typeof setXsrfTokenMock }) => unknown
  ) =>
    selector({
      setUser: setUserMock,
      setXsrfToken: setXsrfTokenMock
    })
}))

vi.mock('@/hooks/useUserHooks', () => ({
  useCaptchaQuery: () => ({
    captchaImgUrl: '/captcha.png',
    isFetchingCaptcha: false,
    refreshCaptcha: refreshCaptchaMock
  }),
  useLoginMutation: () => ({
    login: loginMock,
    isPendingLogin: false
  })
}))

vi.mock('@/components/registerForm', () => ({
  default: () => null
}))

describe('Login page', () => {
  beforeEach(() => {
    pushMock.mockClear()
    setUserMock.mockClear()
    setXsrfTokenMock.mockClear()
    loginMock.mockClear()
    refreshCaptchaMock.mockClear()
    clearQueryClientMock.mockClear()
    pathnameRef.current = '/en/login'
  })

  it('submits login successfully and stores xsrf token', async () => {
    loginMock.mockResolvedValueOnce({
      username: 'felix',
      xsrfToken: 'csrf-from-login'
    })

    const user = userEvent.setup()
    render(<Login />)

    await user.type(screen.getByPlaceholderText('Username'), 'felix')
    await user.type(screen.getByPlaceholderText('Password'), '123456')
    await user.type(screen.getByPlaceholderText('Captcha'), 'abcd')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        username: 'felix',
        password: '123456',
        captcha: 'abcd',
        rememberMe: true
      })
    })

    expect(clearQueryClientMock).toHaveBeenCalledTimes(1)
    expect(setUserMock).toHaveBeenCalledWith({ username: 'felix' })
    expect(setXsrfTokenMock).toHaveBeenCalledWith('csrf-from-login')
    expect(pushMock).toHaveBeenCalledWith('/en/overview')
  })

  it('submits rememberMe as false when Remember me is unchecked', async () => {
    loginMock.mockResolvedValueOnce({
      username: 'felix',
      xsrfToken: 'csrf-from-login'
    })

    const user = userEvent.setup()
    render(<Login />)

    await user.type(screen.getByPlaceholderText('Username'), 'felix')
    await user.type(screen.getByPlaceholderText('Password'), '123456')
    await user.type(screen.getByPlaceholderText('Captcha'), 'abcd')
    await user.click(screen.getByRole('checkbox', { name: /remember me/i }))
    await user.click(screen.getByRole('button', { name: /log in/i }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        username: 'felix',
        password: '123456',
        captcha: 'abcd',
        rememberMe: false
      })
    })
  })

  it('refreshes captcha and clears captcha input on failed login', async () => {
    loginMock.mockRejectedValueOnce(new Error('login failed'))

    const user = userEvent.setup()
    render(<Login />)

    await user.type(screen.getByPlaceholderText('Username'), 'felix')
    await user.type(screen.getByPlaceholderText('Password'), '123456')
    await user.type(screen.getByPlaceholderText('Captcha'), 'abcd')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    await waitFor(() => {
      expect(refreshCaptchaMock).toHaveBeenCalledTimes(1)
    })

    expect(pushMock).not.toHaveBeenCalled()
    expect(setXsrfTokenMock).not.toHaveBeenCalled()
    expect(screen.getByPlaceholderText('Captcha')).toHaveValue('')
  })

  it('links Forgot password to /forgot-password', () => {
    render(<Login />)

    expect(screen.getByRole('link', { name: 'Forgot password' })).toHaveAttribute('href', '/en/forgot-password')
    expect(screen.getByRole('button', { name: 'Register now!' })).toBeInTheDocument()
  })

  it('uses the specified recovery entry text in all three languages', () => {
    expect(messagesFor('en').auth.accountRecoveryEntry).toBe(
      'Want to restore or permanently delete your account? Go to Account Recovery and Deletion.'
    )
    expect(messagesFor('zh-HK').auth.accountRecoveryEntry).toBe('想恢復或徹底刪除帳戶？請前往「帳戶恢復與刪除」。')
    expect(messagesFor('zh-CN').auth.accountRecoveryEntry).toBe('想恢复或彻底删除账户？请前往「账户恢复与删除」。')
  })

  it('links the recovery entry to account recovery in the current login language', () => {
    render(<Login />)

    expect(
      screen.getByRole('link', {
        name: 'Want to restore or permanently delete your account? Go to Account Recovery and Deletion.'
      })
    ).toHaveAttribute('href', '/en/account-recovery')
  })

  it('keeps the recovery entry on the same language as the login page', () => {
    pathnameRef.current = '/zh-HK/login'
    const { unmount } = render(<Login />)

    expect(screen.getByRole('link', { name: '想恢復或徹底刪除帳戶？請前往「帳戶恢復與刪除」。' })).toHaveAttribute(
      'href',
      '/zh-HK/account-recovery'
    )
    unmount()

    pathnameRef.current = '/zh-CN/login'
    render(<Login />)

    expect(screen.getByRole('link', { name: '想恢复或彻底删除账户？请前往「账户恢复与删除」。' })).toHaveAttribute(
      'href',
      '/zh-CN/account-recovery'
    )
  })
})
