import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import OverviewHome from './OverviewHome'
import { resetOverviewPublicApiLang } from './publicApiLang'

const { pushMock, getEmailMock, apiGetMock, pathnameRef } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  getEmailMock: vi.fn(),
  apiGetMock: vi.fn(),
  pathnameRef: { current: '/en/overview' }
}))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({
    push: pushMock
  })
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector: (state: { user: { username: string } | null }) => unknown) =>
    selector({
      user: { username: 'felix' }
    })
}))

vi.mock('@/services/account.service', () => ({
  accountService: {
    getEmail: () => getEmailMock()
  }
}))

vi.mock('@/services/api', () => ({
  default: {
    get: (...args: unknown[]) => apiGetMock(...args)
  },
  handleUnauthorized: vi.fn()
}))

const longUrl = `https://cdn.example.com/${'avatar'.repeat(40)}.png`

const probeOk = {
  isSuccess: true as const,
  code: 'OK' as const,
  message: 'ok',
  data: null
}

const callsDoNotUseBareMe = () => {
  const urls = apiGetMock.mock.calls.map((call) => String(call[0]))
  expect(urls).not.toContain('/me')
  expect(urls).not.toContain('/api/v1/me')
  expect(urls.some((url) => url.endsWith('/api/v1/me'))).toBe(false)
}

const renderOverview = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false }
    }
  })

  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  return render(<OverviewHome />, { wrapper })
}

describe('OverviewHome', () => {
  beforeEach(() => {
    pushMock.mockClear()
    getEmailMock.mockReset()
    apiGetMock.mockReset()
    pathnameRef.current = '/en/overview'
    resetOverviewPublicApiLang()
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost:8080')
    getEmailMock.mockResolvedValue({
      isSuccess: true,
      code: 'OK',
      message: 'ok',
      data: {
        email: 'felix@example.com',
        verified: true,
        nextStepMessage: 'Email is ready.'
      }
    })
    apiGetMock.mockImplementation((url: string) => {
      if (url === '/auth/me') return Promise.resolve(probeOk)
      return Promise.resolve({ isSuccess: true, code: 'OK', message: 'ok', data: { url: longUrl } })
    })
  })

  it('welcomes the auth-store username after GET /api/v1/auth/me', async () => {
    renderOverview()

    expect(screen.getByRole('heading', { name: 'Welcome, felix' })).toBeInTheDocument()
    expect(await screen.findByText('felix@example.com')).toBeInTheDocument()
    expect(screen.getByText('Verified')).toBeInTheDocument()
    expect(screen.getByText('Email is ready.')).toBeInTheDocument()
    expect(apiGetMock).toHaveBeenCalledWith('/auth/me')
    expect(getEmailMock).toHaveBeenCalledTimes(1)
    callsDoNotUseBareMe()
  })

  it('awaits GET /api/v1/auth/me before GET /api/v1/account/email', async () => {
    let resolveProbe: (value: typeof probeOk) => void = () => undefined
    const probe = new Promise<typeof probeOk>((resolve) => {
      resolveProbe = resolve
    })
    apiGetMock.mockImplementation((url: string) => {
      if (url === '/auth/me') return probe
      return Promise.resolve({ isSuccess: true, code: 'OK', message: 'ok', data: { url: longUrl } })
    })

    renderOverview()

    await waitFor(() => {
      expect(apiGetMock).toHaveBeenCalledWith('/auth/me')
    })
    expect(getEmailMock).not.toHaveBeenCalled()
    callsDoNotUseBareMe()

    resolveProbe(probeOk)

    await waitFor(() => {
      expect(getEmailMock).toHaveBeenCalledTimes(1)
    })
    expect(await screen.findByText('felix@example.com')).toBeInTheDocument()
  })

  it('starts the email request after the session probe rejects', async () => {
    let rejectProbe: (reason: unknown) => void = () => undefined
    const probe = new Promise<never>((_resolve, reject) => {
      rejectProbe = reject
    })
    apiGetMock.mockImplementation((url: string) => {
      if (url === '/auth/me') return probe
      return Promise.resolve({ isSuccess: true, code: 'OK', message: 'ok', data: { url: longUrl } })
    })

    renderOverview()

    await waitFor(() => {
      expect(apiGetMock).toHaveBeenCalledWith('/auth/me')
    })
    expect(getEmailMock).not.toHaveBeenCalled()

    rejectProbe(new Error('session rejected'))

    await waitFor(() => {
      expect(getEmailMock).toHaveBeenCalledTimes(1)
    })
    callsDoNotUseBareMe()
  })

  it('does not show the public site or repository blocks', () => {
    renderOverview()

    expect(screen.queryByText('Public site')).not.toBeInTheDocument()
    expect(screen.queryByText('Repositories')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /github\.com\/FelixSiuu\/web-resume-admin$/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /github\.com\/FelixSiuu\/java-resume-backend-public$/ })).not.toBeInTheDocument()
  })

  it('lists public JSON URLs, executes one, and keeps long strings contiguous', async () => {
    const body = {
      isSuccess: true,
      code: 'OK',
      message: 'ok',
      data: { url: longUrl }
    }
    apiGetMock.mockImplementation((url: string) => {
      if (url === '/auth/me') return Promise.resolve(probeOk)
      return Promise.resolve(body)
    })

    const user = userEvent.setup()
    renderOverview()

    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/about')).toBeInTheDocument()
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/projects?featured=true')).toBeInTheDocument()
    expect(screen.queryByText(/\/resume/)).not.toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'en' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'zh-HK' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'zh-CN' })).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Execute Avatar' }))

    const expected = JSON.stringify(body, null, 2)
    await waitFor(() => {
      expect(document.querySelector('pre code')?.textContent).toBe(expected)
    })
    expect(document.querySelector('pre code')?.textContent).toContain(longUrl)
    expect(document.querySelector('img')).toBeNull()
    expect(apiGetMock).toHaveBeenCalledWith('/auth/me')
    expect(apiGetMock).toHaveBeenCalledWith('http://localhost:8080/api/v1/public/felix/avatar', { skipUiLanguage: true })
    callsDoNotUseBareMe()
  })

  it('shows the email API message when binding status fails', async () => {
    getEmailMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'EMAIL_MISSING',
      message: 'Bind an email first.',
      data: null
    })

    renderOverview()

    expect(await screen.findByText('Bind an email first.')).toBeInTheDocument()
  })

  it('does not show the edit resume card', () => {
    renderOverview()

    expect(screen.queryByText('Edit resume')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'About Me' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Core Skills' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Working Exp' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Education' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Contact' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Projects' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Export PDF' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Manage email' })).toBeInTheDocument()
    expect(screen.getByText('Public API')).toBeInTheDocument()
  })

  it('explains public APIs and language selection in the current UI language', () => {
    renderOverview()

    expect(screen.getByText('This section lists public APIs. These URLs can be called without login.')).toBeInTheDocument()
    expect(
      screen.getByText(
        'The response language can be changed in two ways: the query parameter ?lang= and the Accept-Language header. ?lang= takes priority over Accept-Language. If neither is present, the default is en.'
      )
    ).toBeInTheDocument()
  })

  it('does not preselect a public API language from the admin UI locale', () => {
    pathnameRef.current = '/zh-HK/overview'
    renderOverview()

    expect(screen.getByText('本節列出公開 API。這些網址無需登入即可呼叫。')).toBeInTheDocument()
    expect(
      screen.getByText(
        '回應語言可用兩種方式更改：查詢參數 ?lang=，以及 Accept-Language 標頭。?lang= 優先於 Accept-Language。若兩者都沒有，預設語言是 en。'
      )
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'en' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'zh-HK' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'zh-CN' })).not.toBeChecked()
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/about')).toBeInTheDocument()
    expect(screen.queryByText(/about\?lang=/)).not.toBeInTheDocument()
  })

  it('adds the selected lang to listed public API URLs and executes that URL', async () => {
    const user = userEvent.setup()
    renderOverview()

    await user.click(screen.getByRole('radio', { name: 'zh-HK' }))

    expect(screen.getByRole('radio', { name: 'zh-HK' })).toBeChecked()
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/about?lang=zh-HK')).toBeInTheDocument()
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/projects?featured=true&lang=zh-HK')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Execute About' }))

    await waitFor(() => {
      expect(apiGetMock).toHaveBeenCalledWith('http://localhost:8080/api/v1/public/felix/about?lang=zh-HK', {
        skipUiLanguage: true
      })
    })
  })

  it('keeps the public API language radios when the admin UI language changes', async () => {
    const user = userEvent.setup()
    const { unmount } = renderOverview()

    await user.click(screen.getByRole('radio', { name: 'zh-HK' }))
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/about?lang=zh-HK')).toBeInTheDocument()

    unmount()
    pathnameRef.current = '/zh-CN/overview'
    renderOverview()

    expect(screen.getByText('本节列出公开 API。这些地址无需登录即可调用。')).toBeInTheDocument()
    expect(
      screen.getByText(
        '响应语言可用两种方式更改：查询参数 ?lang=，以及 Accept-Language 请求头。?lang= 优先于 Accept-Language。若两者都没有，默认语言是 en。'
      )
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'zh-HK' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'en' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'zh-CN' })).not.toBeChecked()
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/about?lang=zh-HK')).toBeInTheDocument()
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/projects?featured=true&lang=zh-HK')).toBeInTheDocument()
  })

  it('keeps public API language radios unselected when the admin UI language changes', () => {
    const { unmount } = renderOverview()

    expect(screen.getByRole('radio', { name: 'en' })).not.toBeChecked()
    unmount()
    pathnameRef.current = '/zh-HK/overview'
    renderOverview()

    expect(screen.getByRole('radio', { name: 'en' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'zh-HK' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'zh-CN' })).not.toBeChecked()
    expect(screen.getByText('http://localhost:8080/api/v1/public/felix/about')).toBeInTheDocument()
  })
})
