'use client'

/**
 * Mount point for the KAN-51 session probe (`GET /api/v1/me`).
 * This version does not call that endpoint.
 * Add the request here later with the shared API client. It uses the existing
 * HttpOnly ACCESS_TOKEN cookie and does not send XSRF. A logged-in body is
 * BaseVo with `data: null`. HTTP 401 and 403 keep the shared redirect to /login.
 */
export function useSessionProbe() {
  // GET /api/v1/me is intentionally unwired in 2.3.0.
}
