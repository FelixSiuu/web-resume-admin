'use client'

import { useEffect, useState } from 'react'
import api from '@/services/api'

/**
 * Relative to the shared client's `/api/v1` base, so the request is
 * `GET /api/v1/auth/me`. This is not `/me` or `/api/v1/me`.
 * The HttpOnly ACCESS_TOKEN cookie is sent with the client. GET does not add XSRF.
 * A logged-in body is BaseVo with `data: null`.
 * A 401 tries POST /auth/refresh once, then retries this probe. A 403 redirects immediately.
 */
export const sessionProbePath = '/auth/me'

export function useSessionProbe() {
  const [sessionSettled, setSessionSettled] = useState(false)

  useEffect(() => {
    let active = true

    const run = async () => {
      try {
        await api.get<null>(sessionProbePath)
      } catch {
        // 401 and 403 already redirect through the shared interceptor.
      } finally {
        if (active) setSessionSettled(true)
      }
    }

    void run()

    return () => {
      active = false
    }
  }, [])

  return { sessionSettled }
}
