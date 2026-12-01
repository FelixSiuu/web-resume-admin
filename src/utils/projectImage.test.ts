import { describe, expect, it } from 'vitest'
import { heroFollowUp, projectImageFrom } from './projectImage'

const file = new File(['cover'], 'cover.png', { type: 'image/png' })

describe('projectImageFrom', () => {
  it('reads url and caption from projectImageVo', () => {
    expect(projectImageFrom({ url: ' https://cdn.example.com/hero.webp ', caption: ' Launch ' }, 'Portfolio')).toEqual({
      url: 'https://cdn.example.com/hero.webp',
      alt: 'Launch'
    })
  })

  it('treats a missing, null, or blank cover as no image', () => {
    expect(projectImageFrom(undefined, 'Portfolio')).toBeNull()
    expect(projectImageFrom(null, 'Portfolio')).toBeNull()
    expect(projectImageFrom({ url: '   ', caption: 'Launch' }, 'Portfolio')).toBeNull()
  })

  it('uses the fallback alt when caption is null or blank', () => {
    expect(projectImageFrom({ url: 'https://cdn.example.com/hero.webp', caption: null }, 'Portfolio')?.alt).toBe('Portfolio')
    expect(projectImageFrom({ url: 'https://cdn.example.com/hero.webp', caption: '  ' }, 'Portfolio')?.alt).toBe('Portfolio')
  })
})

describe('heroFollowUp', () => {
  it('uploads the stored file only after the caller has a slug, and includes a caption when present', () => {
    expect(heroFollowUp({ slug: 'portfolio-2', file, caption: ' Desk shot ', removeSaved: true })).toEqual({
      kind: 'upload',
      slug: 'portfolio-2',
      file,
      caption: 'Desk shot'
    })
  })

  it('omits caption when the stored file has none', () => {
    expect(heroFollowUp({ slug: 'portfolio', file, caption: '   ', removeSaved: false })).toEqual({
      kind: 'upload',
      slug: 'portfolio',
      file
    })
  })

  it('does not upload when no file is stored, and deletes only a cover the user removed', () => {
    expect(heroFollowUp({ slug: 'portfolio', file: null, caption: 'Changed alt', removeSaved: false })).toEqual({ kind: 'none' })
    expect(heroFollowUp({ slug: 'portfolio-2', file: null, caption: '', removeSaved: true })).toEqual({
      kind: 'delete',
      slug: 'portfolio-2'
    })
  })
})
