import { describe, expect, it } from 'vitest'
import type { NextRequest } from 'next/server'
import { proxy } from './proxy'

const createRequest = (pathname: string, search = ''): NextRequest => {
  const url = new URL(`http://localhost:3000${pathname}${search}`)
  return {
    url: url.toString(),
    nextUrl: url,
    headers: new Headers()
  } as unknown as NextRequest
}

const locationOf = (pathname: string, search = '') => proxy(createRequest(pathname, search)).headers.get('location')

describe('proxy', () => {
  it('redirects "/" directly to "/en/overview"', () => {
    const response = proxy(createRequest('/'))
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/en/overview')
  })

  it('redirects unprefixed existing pages to /en and keeps the query string', () => {
    expect(locationOf('/login')).toBe('http://localhost:3000/en/login')
    expect(locationOf('/about-this-site')).toBe('http://localhost:3000/en/about-this-site')
    expect(locationOf('/overview')).toBe('http://localhost:3000/en/overview')
    expect(locationOf('/overview/aboutme')).toBe('http://localhost:3000/en/overview/aboutme')
    expect(locationOf('/overview/projects/new')).toBe('http://localhost:3000/en/overview/projects/new')
    expect(locationOf('/overview/projects/portfolio')).toBe('http://localhost:3000/en/overview/projects/portfolio')
    expect(locationOf('/forgot-password')).toBe('http://localhost:3000/en/forgot-password')
    expect(locationOf('/account-recovery')).toBe('http://localhost:3000/en/account-recovery')
    expect(locationOf('/reset-password', '?token=abc')).toBe('http://localhost:3000/en/reset-password?token=abc')
    expect(locationOf('/verify-email', '?token=abc')).toBe('http://localhost:3000/en/verify-email?token=abc')
  })

  it('leaves canonical and alias locale prefixes on the path the user typed', () => {
    expect(proxy(createRequest('/en/overview')).status).toBe(200)
    expect(proxy(createRequest('/zh-HK/login')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/zh-HK/about-this-site')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/zh_hk/overview')).status).toBe(200)
    expect(proxy(createRequest('/ZH_HK/reset-password', '?token=abc')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/zh-cn/overview')).status).toBe(200)
    expect(proxy(createRequest('/EN/login')).status).toBe(200)
  })

  it('does not redirect unsupported prefixes or missing legacy paths', () => {
    expect(proxy(createRequest('/fr/overview')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/zh')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/zh_tw')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/overview/missing')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/login/extra')).headers.get('location')).toBeNull()
  })

  it('does not redirect static files or _next', () => {
    expect(proxy(createRequest('/_next/static/chunk.js')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/favicon.ico')).headers.get('location')).toBeNull()
    expect(proxy(createRequest('/vercel.svg')).status).toBe(200)
  })
})
