import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { canonicalizeLocale, DEFAULT_LOCALE, firstPathSegment } from '@/i18n/locale'

/**
 * Route-only redirects. Auth is enforced by the API (HttpOnly ACCESS_TOKEN on the
 * API origin); Axios 401 handler clears client state and sends the user to /{locale}/login.
 *
 * Unprefixed existing pages go to /en/.... A first segment that already matches a UI
 * locale, including aliases such as /zh_hk, is left on the path the user typed.
 * Unsupported prefixes are not redirected; [lang] calls notFound() for those.
 */

const LEGACY_EXACT = new Set([
  '/',
  '/login',
  '/forgot-password',
  '/account-recovery',
  '/reset-password',
  '/verify-email',
  '/about-this-site',
  '/overview',
  '/overview/aboutme',
  '/overview/account',
  '/overview/contact',
  '/overview/coreskills',
  '/overview/education',
  '/overview/export-pdf',
  '/overview/projects',
  '/overview/projects/new',
  '/overview/workingexperience'
])

const isStaticPath = (pathname: string) => {
  if (pathname.startsWith('/_next')) return true
  const last = pathname.split('/').pop() ?? ''
  return last.includes('.')
}

const continueWithLocale = (request: NextRequest, locale: string) => {
  const headers = new Headers(request.headers)
  headers.set('x-locale', locale)
  headers.set('x-pathname', request.nextUrl.pathname)
  return NextResponse.next({
    request: { headers }
  })
}

const isLegacyAdminPath = (pathname: string) => {
  if (LEGACY_EXACT.has(pathname)) return true
  return /^\/overview\/projects\/[^/]+$/.test(pathname)
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (isStaticPath(pathname)) {
    return NextResponse.next()
  }

  const locale = canonicalizeLocale(firstPathSegment(pathname))
  if (locale || !isLegacyAdminPath(pathname)) {
    return continueWithLocale(request, locale ?? DEFAULT_LOCALE)
  }

  const url = new URL(request.url)
  url.pathname = pathname === '/' ? `/${DEFAULT_LOCALE}/overview` : `/${DEFAULT_LOCALE}${pathname}`
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\..*).*)']
}
