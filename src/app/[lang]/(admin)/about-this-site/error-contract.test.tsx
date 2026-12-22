import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/services/api'
import AboutThisSitePage from '@/components/aboutThisSite/AboutThisSitePage'

type RouteResult = {
  status: number
  data: unknown
}

const installAdapter = (handler: (config: InternalAxiosRequestConfig) => RouteResult) => {
  httpClient.defaults.adapter = async (config) => {
    const { status, data } = handler(config)
    const response = {
      data,
      status,
      statusText: 'OK',
      headers: {},
      config
    } as AxiosResponse

    if (status >= 200 && status < 300) return response

    throw new AxiosError(
      `Request failed with status code ${status}`,
      status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      undefined,
      response
    )
  }
}

const locationImpl = () => {
  const implSymbol = Object.getOwnPropertySymbols(window.location).find((symbol) => symbol.description === 'impl')
  if (!implSymbol) throw new Error('jsdom location impl is missing')
  return (window.location as unknown as Record<symbol, { replace: (url: string) => void }>)[implSymbol]
}

const headerValue = (config: InternalAxiosRequestConfig, name: string): string | undefined => {
  const headers = config.headers
  if (!headers) return undefined
  if (typeof headers.get === 'function') {
    const value = headers.get(name)
    return typeof value === 'string' ? value : undefined
  }
  const record = headers as Record<string, unknown>
  const value = record[name] ?? record[name.toLowerCase()]
  return typeof value === 'string' ? value : undefined
}

const renderPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  })

  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  return render(<AboutThisSitePage />, { wrapper })
}

const fillAndSubmit = async () => {
  const user = userEvent.setup()
  renderPage()
  await user.type(screen.getByPlaceholderText('Your name'), 'Ada')
  await user.type(screen.getByPlaceholderText('you@example.com'), 'ada@example.com')
  await user.type(screen.getByPlaceholderText('At least 10 characters'), 'Hello there, this is a message.')
  await user.click(screen.getByRole('button', { name: 'Send message' }))
}

describe('About This Site message BaseVo over HTTP', () => {
  const replace = vi.fn()
  let restoreReplace: (() => void) | undefined
  let originalAdapter: typeof httpClient.defaults.adapter

  beforeEach(() => {
    originalAdapter = httpClient.defaults.adapter
    replace.mockReset()
    window.history.pushState({}, '', '/zh-HK/about-this-site')
    const impl = locationImpl()
    const originalReplace = impl.replace
    impl.replace = replace
    restoreReplace = () => {
      impl.replace = originalReplace
    }
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(async () => {
    httpClient.defaults.adapter = originalAdapter
    restoreReplace?.()
    vi.restoreAllMocks()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

  it('posts /public/felix/messages with Accept-Language and stays on the page when logged out', async () => {
    installAdapter((config) => {
      expect(String(config.method).toUpperCase()).toBe('POST')
      expect(String(config.url)).toBe('/public/felix/messages')
      expect(headerValue(config, 'Accept-Language')).toBe('zh-HK')
      expect(JSON.parse(String(config.data))).toEqual({
        name: 'Ada',
        email: 'ada@example.com',
        subject: '',
        message: 'Hello there, this is a message.',
        website: ''
      })
      return {
        status: 200,
        data: {
          isSuccess: true,
          code: 'OK',
          message: '留言已送出。',
          data: { cd: 18 }
        }
      }
    })

    await fillAndSubmit()

    expect(await screen.findByText('留言已送出。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send again in 18s' })).toBeDisabled()
    expect(replace).not.toHaveBeenCalled()
  })

  it('reads CoolDownVo from a 429 BaseVo and does not redirect to login', async () => {
    installAdapter(() => ({
      status: 429,
      data: {
        isSuccess: false,
        code: 'RATE_LIMITED',
        message: '請求過於頻繁，請稍後再試。',
        data: { cd: 27 }
      }
    }))

    await fillAndSubmit()

    expect(await screen.findByText('請求過於頻繁，請稍後再試。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send again in 27s' })).toBeDisabled()
    expect(replace).not.toHaveBeenCalled()
  })

  it('shows a 4xx validation BaseVo.message and does not invent a cooldown', async () => {
    installAdapter(() => ({
      status: 400,
      data: {
        isSuccess: false,
        code: 'VALIDATION_FAILED',
        message: '內容最少 10 個字。',
        data: null
      }
    }))

    await fillAndSubmit()

    expect(await screen.findByText('內容最少 10 個字。')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled()
    })
    expect(replace).not.toHaveBeenCalled()
  })
})
