import { describe, expect, it } from 'vitest'
import { buildPublicApiUrl, publicEndpoints } from './publicEndpoints'

describe('publicEndpoints', () => {
  it('lists the JSON public reads and omits resume', () => {
    expect(publicEndpoints.map((endpoint) => endpoint.path)).toEqual([
      'about',
      'coreSkills',
      'workingExperiences',
      'education',
      'contact',
      'avatar',
      'projects',
      'projects'
    ])
    expect(publicEndpoints.some((endpoint) => endpoint.path.includes('resume'))).toBe(false)
    expect(publicEndpoints.find((endpoint) => endpoint.key === 'projectsFeatured')?.query).toBe('featured=true')
  })

  it('builds a full URL from the API base and username', () => {
    const featured = publicEndpoints.find((endpoint) => endpoint.key === 'projectsFeatured')
    expect(featured).toBeDefined()
    expect(buildPublicApiUrl('http://localhost:8080/', 'felix', featured!)).toBe(
      'http://localhost:8080/api/v1/public/felix/projects?featured=true'
    )
  })

  it('appends lang after existing query parameters', () => {
    const about = publicEndpoints.find((endpoint) => endpoint.key === 'about')
    const featured = publicEndpoints.find((endpoint) => endpoint.key === 'projectsFeatured')
    expect(about).toBeDefined()
    expect(featured).toBeDefined()
    expect(buildPublicApiUrl('https://api.felixsiu.lol', 'felix', about!, 'zh-HK')).toBe(
      'https://api.felixsiu.lol/api/v1/public/felix/about?lang=zh-HK'
    )
    expect(buildPublicApiUrl('https://api.felixsiu.lol', 'felix', featured!, 'zh-HK')).toBe(
      'https://api.felixsiu.lol/api/v1/public/felix/projects?featured=true&lang=zh-HK'
    )
  })
})
