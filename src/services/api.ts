/* eslint-disable @typescript-eslint/no-explicit-any */
import axios from 'axios'
import type { AxiosError, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { isLoginPath, localeFromPathname, loginPathFor, type Locale } from '@/i18n/locale'
import { clearAuthSession } from '@/services/auth-session'
import { useAuthStore } from '@/stores/auth.store'
import { getCookie } from '@/utils/cookie'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuthRefresh?: boolean
    skipUiLanguage?: boolean
    _retry?: boolean
  }

  export interface AxiosInstance {
    get(url: string, config: AxiosRequestConfig & { responseType: 'blob' }): Promise<Blob>
    get<T = any>(url: string, config?: AxiosRequestConfig): Promise<BaseVo<T>>
    post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<BaseVo<T>>
    put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<BaseVo<T>>
    delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<BaseVo<T>>
  }
}

const CSRF_COOKIE_NAME = 'XSRF_TOKEN'
const CSRF_HEADER_NAME = 'Xsrf-Token'
const CSRF_METHODS = new Set(['POST', 'PUT', 'DELETE'])
const REFRESH_PATH = '/auth/refresh'

export const httpClient = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1`,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

let isHandlingUnauthorized = false
let refreshPromise: Promise<void> | null = null

export const handleUnauthorized = () => {
  if (isHandlingUnauthorized) return

  isHandlingUnauthorized = true
  clearAuthSession()

  if (typeof window !== 'undefined' && !isLoginPath(window.location.pathname)) {
    window.location.replace(loginPathFor(window.location.pathname))
  }

  setTimeout(() => {
    isHandlingUnauthorized = false
  }, 0)
}

const resolveXsrfToken = () => {
  // Prefer LoginVo value (works cross-origin). Cookie fallback helps same-site / localhost.
  return useAuthStore.getState().xsrfToken ?? getCookie(CSRF_COOKIE_NAME)
}

/** Current admin UI language from the path prefix. Alias prefixes such as `/zh_hk` become `zh-HK`. */
export const currentAdminUiLanguage = (): Locale => {
  if (typeof window === 'undefined') return localeFromPathname(undefined)
  return localeFromPathname(window.location.pathname)
}

const queryStringOf = (url: string): string => {
  const withoutHash = url.split('#')[0] ?? url
  const queryIndex = withoutHash.indexOf('?')
  return queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : ''
}

const paramsHaveLang = (params: unknown): boolean => {
  if (!params) return false
  if (typeof URLSearchParams !== 'undefined' && params instanceof URLSearchParams) {
    return params.has('lang')
  }
  if (typeof params === 'object') {
    return Object.prototype.hasOwnProperty.call(params, 'lang')
  }
  return false
}

const requestHasLang = (config: InternalAxiosRequestConfig): boolean => {
  if (paramsHaveLang(config.params)) return true
  const query = queryStringOf(String(config.url ?? ''))
  return query ? new URLSearchParams(query).has('lang') : false
}

const appendLangQuery = (url: string, lang: Locale): string => {
  const hashIndex = url.indexOf('#')
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : ''
  const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url
  const separator = withoutHash.includes('?') ? '&' : '?'
  return `${withoutHash}${separator}lang=${lang}${hash}`
}

const attachAdminUiLanguage = (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
  const method = config.method?.toUpperCase()
  if (!method) return config

  const language = currentAdminUiLanguage()

  if (method === 'GET') {
    if (config.skipUiLanguage || requestHasLang(config)) return config
    config.url = appendLangQuery(String(config.url ?? ''), language)
    return config
  }

  config.headers.set('Accept-Language', language)
  return config
}

const isBaseVo = <T>(value: unknown): value is BaseVo<T> => {
  if (typeof value !== 'object' || value === null) return false

  const record = value as Record<string, unknown>
  return typeof record.isSuccess === 'boolean' && typeof record.code === 'string' && typeof record.message === 'string' && 'data' in record
}

/**
 * Business HTTP 4xx bodies are BaseVo. 401/403 stay rejected so the login redirect is unchanged.
 * 2xx never reaches this helper: the success interceptor already returned response.data.
 */
const baseVoFromError = <T>(error: unknown): BaseVo<T> | undefined => {
  if (!axios.isAxiosError(error)) return undefined

  const status = error.response?.status
  if (status === undefined || status < 400 || status >= 500 || status === 401 || status === 403) return undefined

  const data = error.response?.data
  if (!isBaseVo<T>(data)) return undefined
  return data
}

const withBaseVo = async <T>(request: Promise<BaseVo<T>>): Promise<BaseVo<T>> => {
  try {
    return await request
  } catch (error) {
    const body = baseVoFromError<T>(error)
    if (body) return body
    throw error
  }
}

const refreshAccessToken = (): Promise<void> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const result = await httpClient.post<LoginVo>(REFRESH_PATH, undefined, {
          skipAuthRefresh: true
        })

        if (!result.isSuccess) {
          throw new Error(result.message)
        }

        const { setUser, setXsrfToken } = useAuthStore.getState()
        setXsrfToken(result.data.xsrfToken)
        setUser({ username: result.data.username })
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

httpClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  attachAdminUiLanguage(config)

  const method = config.method?.toUpperCase()
  if (!method || !CSRF_METHODS.has(method)) {
    return config
  }

  const xsrfToken = resolveXsrfToken()
  if (xsrfToken) {
    config.headers.set(CSRF_HEADER_NAME, xsrfToken)
  }

  return config
})

httpClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response.data as any
  },
  async (error: AxiosError) => {
    const status = error.response?.status
    const originalConfig = error.config

    if (status === 500) {
      console.error('💥 伺服器內部錯誤 (500)')
      return Promise.reject(error)
    }

    if (status === 403) {
      console.error('⚠️ 校驗失敗或無權限 (403)')
      handleUnauthorized()
      return Promise.reject(error)
    }

    if (status === 401) {
      const shouldSkipRefresh = !originalConfig || originalConfig.skipAuthRefresh || originalConfig._retry

      if (shouldSkipRefresh) {
        console.error('🔒 認證失效，請重新登入 (401)')
        handleUnauthorized()
        return Promise.reject(error)
      }

      try {
        await refreshAccessToken()
        originalConfig._retry = true
        return httpClient(originalConfig)
      } catch {
        console.error('🔒 Refresh 失敗，請重新登入 (401)')
        handleUnauthorized()
        return Promise.reject(error)
      }
    }

    return Promise.reject(error)
  }
)

interface ApiClient {
  get(url: string, config: AxiosRequestConfig & { responseType: 'blob' }): Promise<Blob>
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<BaseVo<T>>
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<BaseVo<T>>
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<BaseVo<T>>
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<BaseVo<T>>
}

const api = {
  get(url: string, config?: AxiosRequestConfig) {
    if (config?.responseType === 'blob') {
      return httpClient.get(url, config as AxiosRequestConfig & { responseType: 'blob' })
    }
    return withBaseVo(httpClient.get(url, config))
  },
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    return withBaseVo<T>(httpClient.post<T>(url, data, config))
  },
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    return withBaseVo<T>(httpClient.put<T>(url, data, config))
  },
  delete<T = any>(url: string, config?: AxiosRequestConfig) {
    return withBaseVo<T>(httpClient.delete<T>(url, config))
  }
} as ApiClient

export default api
