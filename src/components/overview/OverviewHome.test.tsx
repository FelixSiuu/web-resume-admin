import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import OverviewHome from './OverviewHome'

const { pushMock, getEmailMock, apiGetMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  getEmailMock: vi.fn(),
  apiGetMock: vi.fn()
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/overview',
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
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost:8080')
    vi.stubEnv('NEXT_PUBLIC_PUBLIC_SITE_URL', 'https://web-profolio-felix.vercel.app/')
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

  it('links the configured public site and the two GitHub repositories', () => {
    renderOverview()

    const publicSite = screen.getByRole('link', { name: /https:\/\/web-profolio-felix\.vercel\.app\// })
    expect(publicSite).toHaveAttribute('href', 'https://web-profolio-felix.vercel.app/')
    expect(publicSite).toHaveAttribute('target', '_blank')

    expect(screen.getByRole('link', { name: /github\.com\/FelixSiuu\/web-resume-admin$/ })).toHaveAttribute(
      'href',
      'https://github.com/FelixSiuu/web-resume-admin'
    )
    expect(screen.getByRole('link', { name: /github\.com\/FelixSiuu\/java-resume-backend-public$/ })).toHaveAttribute(
      'href',
      'https://github.com/FelixSiuu/java-resume-backend-public'
    )
    expect(screen.queryByRole('link', { name: /github\.com\/FelixSiuu\/java-resume-backend$/ })).not.toBeInTheDocument()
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

  it('opens an existing editor route', async () => {
    const user = userEvent.setup()
    renderOverview()

    await user.click(screen.getByRole('button', { name: 'About Me' }))
    expect(pushMock).toHaveBeenCalledWith('/en/overview/aboutme')
  })
})
