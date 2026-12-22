import type { Locale } from '@/i18n/locale'

export type PublicEndpoint = {
  key: string
  label: string
  path: string
  query?: string
}

/**
 * JSON public reads only. `resume` (HTML) and `resume/export` (PDF) are omitted.
 */
export const publicEndpoints: readonly PublicEndpoint[] = [
  { key: 'about', label: 'About', path: 'about' },
  { key: 'coreSkills', label: 'Core Skills', path: 'coreSkills' },
  { key: 'workingExperiences', label: 'Working Experience', path: 'workingExperiences' },
  { key: 'education', label: 'Education', path: 'education' },
  { key: 'contact', label: 'Contact', path: 'contact' },
  { key: 'avatar', label: 'Avatar', path: 'avatar' },
  { key: 'projects', label: 'Projects', path: 'projects' },
  { key: 'projectsFeatured', label: 'Featured projects', path: 'projects', query: 'featured=true' }
]

export function buildPublicApiUrl(apiBase: string, username: string, endpoint: PublicEndpoint, lang?: Locale): string {
  const base = apiBase.replace(/\/+$/, '')
  const user = encodeURIComponent(username)
  const parts: string[] = []
  if (endpoint.query) parts.push(endpoint.query)
  if (lang) parts.push(`lang=${lang}`)
  const query = parts.length > 0 ? `?${parts.join('&')}` : ''
  return `${base}/api/v1/public/${user}/${endpoint.path}${query}`
}
