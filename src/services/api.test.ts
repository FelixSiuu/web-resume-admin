import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api, { httpClient } from './api'
import { userService } from './user.service'
import { useAuthStore } from '@/stores/auth.store'

type RouteResult = {
  status: number
  data: unknown
}

const ok = <T>(message: string, data: T, code = 'OK'): BaseVo<T> => ({
  isSuccess: true,
  code: code as 'OK',
  message,
  data
})

const fail = <T>(message: string, data: T | null, code: string): BaseVo<T> => ({
  isSuccess: false,
  code,
  message,
  data
})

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

describe('API BaseVo contract', () => {
  const replace = vi.fn()
  let restoreReplace: (() => void) | undefined
  let originalAdapter: typeof httpClient.defaults.adapter

  beforeEach(() => {
    originalAdapter = httpClient.defaults.adapter
    replace.mockReset()
    window.history.pushState({}, '', '/forgot-password')
    const impl = locationImpl()
    const originalReplace = impl.replace
    impl.replace = replace
    restoreReplace = () => {
      impl.replace = originalReplace
    }
    useAuthStore.setState({ user: null, xsrfToken: null })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(async () => {
    httpClient.defaults.adapter = originalAdapter
    restoreReplace?.()
    vi.restoreAllMocks()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

  it('returns the 2xx BaseVo, including forgot-password data.cd, without redirecting', async () => {
    const body = ok('We sent a reset link to your inbox.', { cd: 45 })
    installAdapter((config) => {
      expect(config.url).toContain('/auth/forgot-password')
      expect(config.skipAuthRefresh).toBeUndefined()
      return { status: 200, data: body }
    })

    await expect(userService.forgotPassword({ email: 'user@example.com', captcha: 'abcd' })).resolves.toEqual(body)
    expect(replace).not.toHaveBeenCalled()
  })

  it('returns a 2xx captcha failure BaseVo when data is null and does not invent a cooldown', async () => {
    const body = fail('Captcha is incorrect', null, 'CAPTCHA_INVALID')
    installAdapter(() => ({ status: 200, data: body }))

    const result = await userService.forgotPassword({ email: 'user@example.com', captcha: 'bad' })

    expect(result).toEqual(body)
    expect(result.data).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('reads CoolDownVo from a forgot-password 4xx body and does not redirect', async () => {
    const body = fail('Please wait before requesting another link.', { cd: 30 }, 'RATE_LIMIT')
    installAdapter((config) => {
      expect(config.skipAuthRefresh).toBeUndefined()
      return { status: 400, data: body }
    })

    await expect(userService.forgotPassword({ email: 'user@example.com', captcha: 'abcd' })).resolves.toEqual(body)
    expect(replace).not.toHaveBeenCalled()
  })

  it('reads a captcha BaseVo from a forgot-password 4xx body when data is null', async () => {
    const body = fail('Captcha is incorrect', null, 'CAPTCHA_INVALID')
    installAdapter(() => ({ status: 400, data: body }))

    const result = await userService.forgotPassword({ email: 'user@example.com', captcha: 'bad' })

    expect(result).toEqual(body)
    expect(result.data).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('reads a 4xx BaseVo for validate-reset-token without redirecting', async () => {
    const body = fail('Reset link is invalid or has expired.', null, 'TOKEN_EXPIRED')
    installAdapter((config) => {
      expect(config.url).toContain('/auth/validate-reset-token')
      expect(config.skipAuthRefresh).toBeUndefined()
      return { status: 400, data: body }
    })

    await expect(userService.validateResetToken({ token: 'expired-token' })).resolves.toEqual(body)
    expect(replace).not.toHaveBeenCalled()
  })

  it('reads a 4xx BaseVo for reset-password without redirecting', async () => {
    const body = fail('Reset link is invalid or has expired.', null, 'TOKEN_EXPIRED')
    installAdapter((config) => {
      expect(config.url).toContain('/auth/reset-password')
      expect(config.skipAuthRefresh).toBeUndefined()
      return { status: 422, data: body }
    })

    await expect(userService.resetPassword({ token: 'expired-token', password: 'abc12345' })).resolves.toEqual(body)
    expect(replace).not.toHaveBeenCalled()
  })

  it('reads a 4xx BaseVo from non-auth endpoints', async () => {
    const body = fail('Paragraph is required', null, 'VALIDATION')
    installAdapter((config) => {
      expect(config.url).toContain('/myInfo/about')
      return { status: 400, data: body }
    })

    await expect(api.post('/myInfo/about', { paragraph: '' })).resolves.toEqual(body)
    expect(replace).not.toHaveBeenCalled()
  })

  it('rejects a 4xx response that is not BaseVo and does not redirect', async () => {
    installAdapter(() => ({ status: 400, data: '<html>bad request</html>' }))

    await expect(userService.forgotPassword({ email: 'user@example.com', captcha: 'abcd' })).rejects.toSatisfy(
      (error: unknown) => axios.isAxiosError(error) && error.response?.status === 400
    )
    expect(replace).not.toHaveBeenCalled()
  })

  it('rejects HTTP 500 even when the body looks like BaseVo, and does not redirect', async () => {
    installAdapter(() => ({
      status: 500,
      data: fail('Server exploded', null, 'INTERNAL')
    }))

    await expect(api.get('/myInfo/about')).rejects.toSatisfy(
      (error: unknown) => axios.isAxiosError(error) && error.response?.status === 500
    )
    expect(replace).not.toHaveBeenCalled()
  })

  it('tries refresh once when forgot-password returns 401, then redirects', async () => {
    const body = fail('Session expired', { cd: 10 }, 'UNAUTHORIZED')
    const calls: string[] = []
    installAdapter((config) => {
      const url = String(config.url)
      calls.push(url)
      if (url.includes('/auth/refresh')) {
        expect(config.skipAuthRefresh).toBe(true)
        return { status: 401, data: fail('refresh expired', null, 'UNAUTHORIZED') }
      }
      return { status: 401, data: body }
    })

    await expect(userService.forgotPassword({ email: 'user@example.com', captcha: 'abcd' })).rejects.toMatchObject({
      response: { status: 401, data: body }
    })
    expect(calls.filter((url) => url.includes('/auth/refresh'))).toHaveLength(1)
    expect(replace).toHaveBeenCalledWith('/en/login')
  })

  it('redirects to /login and keeps rejecting when forgot-password returns 403', async () => {
    const body = fail('Forbidden', null, 'FORBIDDEN')
    installAdapter((config) => {
      expect(String(config.url)).not.toContain('/auth/refresh')
      return { status: 403, data: body }
    })

    await expect(userService.forgotPassword({ email: 'user@example.com', captcha: 'abcd' })).rejects.toMatchObject({
      response: { status: 403, data: body }
    })
    expect(replace).toHaveBeenCalledWith('/en/login')
  })

  it('tries refresh once when login returns 401, and does not redirect while already on /login', async () => {
    window.history.pushState({}, '', '/login')
    const calls: string[] = []
    installAdapter((config) => {
      const url = String(config.url)
      calls.push(url)
      if (url.includes('/auth/refresh')) {
        expect(config.skipAuthRefresh).toBe(true)
        return { status: 401, data: fail('refresh expired', null, 'UNAUTHORIZED') }
      }
      return { status: 401, data: fail('Invalid credentials', null, 'UNAUTHORIZED') }
    })

    await expect(
      userService.login({ username: 'felix', password: 'secret', captcha: 'abcd', rememberMe: true })
    ).rejects.toMatchObject({ response: { status: 401 } })
    expect(calls.filter((url) => url.includes('/auth/refresh'))).toHaveLength(1)
    expect(replace).not.toHaveBeenCalled()
  })

  it.each(['/myInfo/about', '/auth/me', '/auth/delete-token'])(
    'refreshes once on a 401 from %s and retries the original request',
    async (path) => {
      const calls: string[] = []
      installAdapter((config) => {
        const url = String(config.url)
        calls.push(url)
        if (url.includes('/auth/refresh')) {
          expect(config.skipAuthRefresh).toBe(true)
          return {
            status: 200,
            data: ok('refreshed', { username: 'felix', xsrfToken: 'xsrf-next' })
          }
        }
        if (url.includes(path) && !config._retry) {
          return { status: 401, data: fail('expired', null, 'UNAUTHORIZED') }
        }
        return { status: 200, data: ok('loaded', [{ id: 1 }]) }
      })

      await expect(api.get(path)).resolves.toEqual(ok('loaded', [{ id: 1 }]))
      expect(calls.filter((url) => url.includes('/auth/refresh'))).toHaveLength(1)
      expect(calls.filter((url) => url.includes(path) && !url.includes('/auth/refresh'))).toHaveLength(2)
      expect(useAuthStore.getState().xsrfToken).toBe('xsrf-next')
      expect(useAuthStore.getState().user).toEqual({ username: 'felix' })
      expect(replace).not.toHaveBeenCalled()
    }
  )

  it('redirects to /login when the refresh request returns 401', async () => {
    const calls: string[] = []
    installAdapter((config) => {
      const url = String(config.url)
      calls.push(url)
      if (url.includes('/auth/refresh')) {
        return { status: 401, data: fail('refresh expired', null, 'UNAUTHORIZED') }
      }
      return { status: 401, data: fail('expired', null, 'UNAUTHORIZED') }
    })

    await expect(api.get('/myInfo/about')).rejects.toMatchObject({ response: { status: 401 } })
    expect(calls.filter((url) => url.includes('/auth/refresh'))).toHaveLength(1)
    expect(replace).toHaveBeenCalledWith('/en/login')
  })

  it('keeps the current locale when an auth failure redirects to login', async () => {
    window.history.pushState({}, '', '/zh_hk/overview')
    installAdapter(() => ({ status: 403, data: fail('nope', null, 'FORBIDDEN') }))

    await expect(api.get('/myInfo/about')).rejects.toMatchObject({ response: { status: 403 } })
    expect(replace).toHaveBeenCalledWith('/zh-HK/login')
  })

  it('redirects to /login when a business request returns 403', async () => {
    installAdapter((config) => {
      expect(String(config.url)).not.toContain('/auth/refresh')
      return { status: 403, data: fail('nope', null, 'FORBIDDEN') }
    })

    await expect(api.get('/myInfo/about')).rejects.toMatchObject({ response: { status: 403 } })
    expect(replace).toHaveBeenCalledWith('/en/login')
  })
})

const headerValue = (config: InternalAxiosRequestConfig, name: string): string | undefined => {
  const headers = config.headers
  if (headers && typeof headers.get === 'function') {
    const value = headers.get(name)
    return typeof value === 'string' ? value : undefined
  }
  const record = headers as Record<string, unknown> | undefined
  const value = record?.[name] ?? record?.[name.toLowerCase()]
  return typeof value === 'string' ? value : undefined
}

const langCount = (url: string): number => {
  const query = url.split('?')[1]?.split('#')[0] ?? ''
  return new URLSearchParams(query).getAll('lang').length
}

describe('API admin UI language', () => {
  let originalAdapter: typeof httpClient.defaults.adapter

  beforeEach(() => {
    originalAdapter = httpClient.defaults.adapter
    useAuthStore.setState({ user: null, xsrfToken: null })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(async () => {
    httpClient.defaults.adapter = originalAdapter
    vi.restoreAllMocks()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

  it.each([
    ['/zh-HK/overview', 'zh-HK'],
    ['/zh-CN/login', 'zh-CN'],
    ['/en/overview/aboutme', 'en'],
    ['/zh_hk/overview', 'zh-HK'],
    ['/ZH_CN/forgot-password', 'zh-CN']
  ] as const)('adds the canonical lang query on GET from %s', async (pathname, language) => {
    window.history.pushState({}, '', pathname)
    installAdapter((config) => {
      expect(config.method?.toUpperCase()).toBe('GET')
      expect(String(config.url)).toBe(`/myInfo/about?lang=${language}`)
      expect(headerValue(config, 'Accept-Language')).toBeUndefined()
      return { status: 200, data: ok('loaded', []) }
    })

    await expect(api.get('/myInfo/about')).resolves.toEqual(ok('loaded', []))
  })

  it('appends lang and keeps existing GET query parameters', async () => {
    window.history.pushState({}, '', '/zh-HK/overview')
    installAdapter((config) => {
      expect(String(config.url)).toBe('/myInfo/projects?featured=true&lang=zh-HK')
      return { status: 200, data: ok('loaded', []) }
    })

    await expect(api.get('/myInfo/projects?featured=true')).resolves.toEqual(ok('loaded', []))
  })

  it('does not add a second lang when the GET URL already has one', async () => {
    window.history.pushState({}, '', '/zh-CN/overview')
    installAdapter((config) => {
      expect(String(config.url)).toBe('/myInfo/about?lang=en')
      expect(langCount(String(config.url))).toBe(1)
      return { status: 200, data: ok('loaded', []) }
    })

    await expect(api.get('/myInfo/about?lang=en')).resolves.toEqual(ok('loaded', []))
  })

  it.each([
    ['/zh-HK/login', 'zh-HK'],
    ['/zh-CN/register', 'zh-CN'],
    ['/en/forgot-password', 'en'],
    ['/zh_hk/reset-password', 'zh-HK']
  ] as const)('sends the canonical Accept-Language on POST from %s', async (pathname, language) => {
    window.history.pushState({}, '', pathname)
    installAdapter((config) => {
      expect(config.method?.toUpperCase()).toBe('POST')
      expect(String(config.url)).toBe('/auth/login')
      expect(headerValue(config, 'Accept-Language')).toBe(language)
      return { status: 200, data: ok('ok', { username: 'felix', xsrfToken: 'xsrf' }) }
    })

    await expect(api.post('/auth/login', { username: 'felix' })).resolves.toEqual(
      ok('ok', { username: 'felix', xsrfToken: 'xsrf' })
    )
  })

  it('sends Accept-Language on PUT and DELETE', async () => {
    window.history.pushState({}, '', '/zh-CN/overview/account')
    const seen: Array<{ method: string; language: string | undefined; url: string }> = []
    installAdapter((config) => {
      seen.push({
        method: String(config.method).toUpperCase(),
        language: headerValue(config, 'Accept-Language'),
        url: String(config.url)
      })
      return { status: 200, data: ok('ok', null) }
    })

    await expect(api.put('/account/update-email', { email: 'felix@example.com' })).resolves.toEqual(ok('ok', null))
    await expect(api.delete('/account', { data: { code: 'AbC123' } })).resolves.toEqual(ok('ok', null))

    expect(seen).toEqual([
      { method: 'PUT', language: 'zh-CN', url: '/account/update-email' },
      { method: 'DELETE', language: 'zh-CN', url: '/account' }
    ])
  })

  it('attaches language on login, captcha, register, verify, reset, account email, and resume calls', async () => {
    window.history.pushState({}, '', '/zh-HK/login')
    const seen: Array<{ method: string; url: string; language: string | undefined }> = []
    installAdapter((config) => {
      seen.push({
        method: String(config.method).toUpperCase(),
        url: String(config.url),
        language: headerValue(config, 'Accept-Language')
      })
      if (String(config.url).startsWith('/resume')) {
        return { status: 200, data: new Blob(['pdf']) }
      }
      return { status: 200, data: ok('ok', null) }
    })

    await userService.getCaptcha()
    await userService.login({ username: 'felix', password: 'secret', captcha: 'abcd', rememberMe: false })
    await userService.register({ username: 'felix', password: 'secret', email: 'felix@example.com' })
    await userService.verifyEmail({ token: 'email-token' })
    await userService.forgotPassword({ email: 'felix@example.com', captcha: 'abcd' })
    await userService.resetPassword({ token: 'reset-token', password: 'abc12345' })
    await api.get('/account/email')
    await api.put('/account/update-email', { email: 'felix@example.com' })
    await api.post('/myInfo/projects', { name: 'Portfolio' })
    await api.put('/myInfo/projects/portfolio', { name: 'Portfolio' })
    await api.delete('/myInfo/projects/portfolio')
    await api.get('/resume', { responseType: 'blob' })

    expect(seen).toEqual([
      { method: 'GET', url: '/auth/captcha?lang=zh-HK', language: undefined },
      { method: 'POST', url: '/auth/login', language: 'zh-HK' },
      { method: 'POST', url: '/auth/register', language: 'zh-HK' },
      { method: 'POST', url: '/auth/verify-email', language: 'zh-HK' },
      { method: 'POST', url: '/auth/forgot-password', language: 'zh-HK' },
      { method: 'POST', url: '/auth/reset-password', language: 'zh-HK' },
      { method: 'GET', url: '/account/email?lang=zh-HK', language: undefined },
      { method: 'PUT', url: '/account/update-email', language: 'zh-HK' },
      { method: 'POST', url: '/myInfo/projects', language: 'zh-HK' },
      { method: 'PUT', url: '/myInfo/projects/portfolio', language: 'zh-HK' },
      { method: 'DELETE', url: '/myInfo/projects/portfolio', language: 'zh-HK' },
      { method: 'GET', url: '/resume?lang=zh-HK', language: undefined }
    ])
  })

  it('keeps the same language on GET 401 refresh and retry', async () => {
    window.history.pushState({}, '', '/zh-HK/overview')
    const seen: Array<{ method: string; url: string; language: string | undefined }> = []
    installAdapter((config) => {
      const url = String(config.url)
      seen.push({
        method: String(config.method).toUpperCase(),
        url,
        language: headerValue(config, 'Accept-Language')
      })
      if (url.includes('/auth/refresh')) {
        expect(config.skipAuthRefresh).toBe(true)
        return {
          status: 200,
          data: ok('refreshed', { username: 'felix', xsrfToken: 'xsrf-next' })
        }
      }
      if (url.includes('/myInfo/about') && !config._retry) {
        return { status: 401, data: fail('expired', null, 'UNAUTHORIZED') }
      }
      return { status: 200, data: ok('loaded', [{ id: 1 }]) }
    })

    await expect(api.get('/myInfo/about')).resolves.toEqual(ok('loaded', [{ id: 1 }]))
    expect(seen).toEqual([
      { method: 'GET', url: '/myInfo/about?lang=zh-HK', language: undefined },
      { method: 'POST', url: '/auth/refresh', language: 'zh-HK' },
      { method: 'GET', url: '/myInfo/about?lang=zh-HK', language: undefined }
    ])
    expect(seen.filter((call) => call.url.includes('/myInfo/about')).every((call) => langCount(call.url) === 1)).toBe(true)
  })

  it('keeps the same Accept-Language on POST 401 refresh and retry', async () => {
    window.history.pushState({}, '', '/zh-CN/overview/aboutme')
    const seen: Array<{ method: string; url: string; language: string | undefined }> = []
    installAdapter((config) => {
      const url = String(config.url)
      seen.push({
        method: String(config.method).toUpperCase(),
        url,
        language: headerValue(config, 'Accept-Language')
      })
      if (url.includes('/auth/refresh')) {
        return {
          status: 200,
          data: ok('refreshed', { username: 'felix', xsrfToken: 'xsrf-next' })
        }
      }
      if (url.includes('/myInfo/about') && !config._retry) {
        return { status: 401, data: fail('expired', null, 'UNAUTHORIZED') }
      }
      return { status: 200, data: ok('saved', null) }
    })

    await expect(api.post('/myInfo/about', { paragraph: 'Hello' })).resolves.toEqual(ok('saved', null))
    expect(seen).toEqual([
      { method: 'POST', url: '/myInfo/about', language: 'zh-CN' },
      { method: 'POST', url: '/auth/refresh', language: 'zh-CN' },
      { method: 'POST', url: '/myInfo/about', language: 'zh-CN' }
    ])
  })

  it('does not add the admin UI language to an Overview public Execute GET', async () => {
    window.history.pushState({}, '', '/zh-HK/overview')
    const publicUrl = 'http://localhost:8080/api/v1/public/felix/projects?featured=true'
    installAdapter((config) => {
      expect(String(config.url)).toBe(publicUrl)
      expect(langCount(String(config.url))).toBe(0)
      expect(config.skipUiLanguage).toBe(true)
      return { status: 200, data: ok('ok', []) }
    })

    await expect(api.get(publicUrl, { skipUiLanguage: true })).resolves.toEqual(ok('ok', []))
  })

  it('leaves an existing lang on an Overview public Execute GET unchanged', async () => {
    window.history.pushState({}, '', '/zh-HK/overview')
    const publicUrl = 'http://localhost:8080/api/v1/public/felix/about?lang=en'
    installAdapter((config) => {
      expect(String(config.url)).toBe(publicUrl)
      expect(langCount(String(config.url))).toBe(1)
      return { status: 200, data: ok('ok', []) }
    })

    await expect(api.get(publicUrl, { skipUiLanguage: true })).resolves.toEqual(ok('ok', []))
  })
})
