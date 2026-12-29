import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/services/api'
import AccountRecoveryPage from './page'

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

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  return render(<AccountRecoveryPage />, { wrapper })
}

describe('Account recovery BaseVo over HTTP', () => {
  const replace = vi.fn()
  let restoreReplace: (() => void) | undefined
  let originalAdapter: typeof httpClient.defaults.adapter

  beforeEach(() => {
    originalAdapter = httpClient.defaults.adapter
    replace.mockReset()
    window.history.pushState({}, '', '/zh-HK/account-recovery')
    const impl = locationImpl()
    const originalReplace = impl.replace
    impl.replace = replace
    restoreReplace = () => {
      impl.replace = originalReplace
    }
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(async () => {
    cleanup()
    vi.clearAllTimers()
    httpClient.defaults.adapter = originalAdapter
    restoreReplace?.()
    vi.restoreAllMocks()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

  it('posts query-token with Accept-Language and uses data.cd from HTTP 200', async () => {
    installAdapter((config) => {
      expect(String(config.method).toUpperCase()).toBe('POST')
      expect(String(config.url)).toBe('/account/recovery/query-token')
      expect(headerValue(config, 'Accept-Language')).toBe('zh-HK')
      expect(JSON.parse(String(config.data))).toEqual({ username: 'felix' })
      return {
        status: 200,
        data: {
          isSuccess: true,
          code: 'OK',
          message: '查詢驗證碼已寄出。',
          data: { cd: 3 }
        }
      }
    })

    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Username'), { target: { value: 'felix' } })
    fireEvent.click(screen.getByRole('button', { name: /send query code/i }))

    expect(await screen.findByText('查詢驗證碼已寄出。')).toBeInTheDocument()
    const cooldownButton = await screen.findByRole('button', { name: /^Resend in \d+s$/ })
    expect(cooldownButton).toBeDisabled()
    expect(Number(cooldownButton.textContent?.match(/(\d+)/)?.[1])).toBeLessThanOrEqual(3)
    expect(replace).not.toHaveBeenCalled()
  })

  it('uses RATE_LIMITED data.cd from an HTTP 4xx body and stays on the page', async () => {
    installAdapter(() => ({
      status: 429,
      data: {
        isSuccess: false,
        code: 'RATE_LIMITED',
        message: 'Please wait before requesting another code.',
        data: { cd: 3 }
      }
    }))

    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Username'), { target: { value: 'felix' } })
    fireEvent.click(screen.getByRole('button', { name: /send query code/i }))

    expect(await screen.findByText('Please wait before requesting another code.')).toBeInTheDocument()
    const cooldownButton = await screen.findByRole('button', { name: /^Resend in \d+s$/ })
    expect(cooldownButton).toBeDisabled()
    expect(Number(cooldownButton.textContent?.match(/(\d+)/)?.[1])).toBeLessThanOrEqual(3)
    expect(replace).not.toHaveBeenCalled()
  })

  it('queries and permanently deletes with Accept-Language on POST and DELETE', async () => {
    const seen: Array<{ method: string; url: string; language: string | undefined; body: unknown }> = []
    installAdapter((config) => {
      const method = String(config.method).toUpperCase()
      const url = String(config.url)
      seen.push({
        method,
        url,
        language: headerValue(config, 'Accept-Language'),
        body: config.data ? JSON.parse(String(config.data)) : null
      })

      if (url.endsWith('/query')) {
        return {
          status: 200,
          data: {
            isSuccess: true,
            code: 'OK',
            message: 'found',
            data: {
              username: 'felix',
              deletedAt: '2026-12-23T08:00:00Z',
              permanentlyDeleteTime: '2027-01-22T08:00:00Z',
              expiresInSeconds: 30
            }
          }
        }
      }

      if (url.endsWith('/permanent-delete-token')) {
        return {
          status: 200,
          data: {
            isSuccess: true,
            code: 'OK',
            message: 'permanent-delete code sent',
            data: { cd: 0 }
          }
        }
      }

      return {
        status: 200,
        data: {
          isSuccess: true,
          code: 'OK',
          message: 'ok',
          data: null
        }
      }
    })

    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Query code'), { target: { value: 'AbC123' } })
    fireEvent.click(screen.getByRole('button', { name: /query deleted account/i }))
    expect(await screen.findByText('felix')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Send permanent-delete code' }))
    expect(await screen.findByText('permanent-delete code sent')).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('Permanent-delete code'), { target: { value: 'XyZ789' } })
    fireEvent.click(screen.getByRole('button', { name: 'Permanently delete' }))

    expect(await screen.findByText('Account permanently deleted.')).toBeInTheDocument()
    expect(seen).toEqual([
      {
        method: 'POST',
        url: '/account/recovery/query',
        language: 'zh-HK',
        body: { code: 'AbC123' }
      },
      {
        method: 'POST',
        url: '/account/recovery/permanent-delete-token',
        language: 'zh-HK',
        body: { code: 'AbC123' }
      },
      {
        method: 'DELETE',
        url: '/account/recovery/permanent-delete',
        language: 'zh-HK',
        body: { code: 'AbC123', permanentDeleteCode: 'XyZ789' }
      }
    ])
    expect(replace).not.toHaveBeenCalled()
  })

  it('restores with Accept-Language on POST and stays on the page', async () => {
    const seen: Array<{ method: string; url: string; language: string | undefined }> = []
    installAdapter((config) => {
      seen.push({
        method: String(config.method).toUpperCase(),
        url: String(config.url),
        language: headerValue(config, 'Accept-Language')
      })

      if (String(config.url).endsWith('/query')) {
        return {
          status: 200,
          data: {
            isSuccess: true,
            code: 'OK',
            message: 'found',
            data: {
              username: 'felix',
              deletedAt: '2026-12-23T08:00:00Z',
              permanentlyDeleteTime: '2027-01-22T08:00:00Z',
              expiresInSeconds: 30
            }
          }
        }
      }

      return {
        status: 200,
        data: {
          isSuccess: true,
          code: 'OK',
          message: 'ok',
          data: null
        }
      }
    })

    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Query code'), { target: { value: 'AbC123' } })
    fireEvent.click(screen.getByRole('button', { name: /query deleted account/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'Restore account' }))

    expect(await screen.findByText('Your account has been restored.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to login' })).toHaveAttribute('href', '/en/login')
    expect(seen).toEqual([
      { method: 'POST', url: '/account/recovery/query', language: 'zh-HK' },
      { method: 'POST', url: '/account/recovery/restore', language: 'zh-HK' }
    ])
    expect(replace).not.toHaveBeenCalled()
  })

  it('redirects to /login on 401 and does not apply cooldown data', async () => {
    installAdapter(() => ({
      status: 401,
      data: {
        isSuccess: false,
        code: 'UNAUTHORIZED',
        message: 'Session expired',
        data: { cd: 10 }
      }
    }))

    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Username'), { target: { value: 'felix' } })
    fireEvent.click(screen.getByRole('button', { name: /send query code/i }))

    expect(await screen.findByText('Request failed with status code 401')).toBeInTheDocument()
    expect(screen.queryByText('Session expired')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /resend in/i })).not.toBeInTheDocument()
    expect(replace).toHaveBeenCalledWith('/zh-HK/login')
  })
})
