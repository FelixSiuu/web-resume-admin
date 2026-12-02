import { describe, expect, it } from 'vitest'
import { heroFollowUp, projectImageFrom } from './projectImage'

const file = new File(['cover'], 'cover.png', { type: 'image/png' })

describe('projectImageFrom', () => {
  it('reads url and caption from heroImage', () => {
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
  it('uploads the stored file and does not also plan a caption PUT', () => {
    expect(
      heroFollowUp({
        slug: 'portfolio-2',
        file,
        caption: ' Desk shot ',
        removeSaved: true,
        hasSavedCover: true,
        savedCaption: 'Old'
      })
    ).toEqual({
      kind: 'upload',
      slug: 'portfolio-2',
      file,
      caption: 'Desk shot'
    })
  })

  it('omits caption when the stored file has none', () => {
    expect(heroFollowUp({ slug: 'portfolio', file, caption: '   ', removeSaved: false, hasSavedCover: false, savedCaption: null })).toEqual({
      kind: 'upload',
      slug: 'portfolio',
      file
    })
  })

  it('deletes a pending remove without a caption PUT', () => {
    expect(
      heroFollowUp({ slug: 'portfolio-2', file: null, caption: '', removeSaved: true, hasSavedCover: true, savedCaption: 'Launch' })
    ).toEqual({
      kind: 'delete',
      slug: 'portfolio-2'
    })
  })

  it('plans a caption PUT only when a saved cover caption changed', () => {
    expect(
      heroFollowUp({ slug: 'portfolio-2', file: null, caption: ' Desk shot ', removeSaved: false, hasSavedCover: true, savedCaption: 'Launch' })
    ).toEqual({ kind: 'caption', slug: 'portfolio-2', caption: 'Desk shot' })

    expect(
      heroFollowUp({ slug: 'portfolio', file: null, caption: '', removeSaved: false, hasSavedCover: true, savedCaption: 'Launch' })
    ).toEqual({ kind: 'caption', slug: 'portfolio', caption: '' })

    expect(
      heroFollowUp({ slug: 'portfolio', file: null, caption: 'Launch', removeSaved: false, hasSavedCover: true, savedCaption: 'Launch' })
    ).toEqual({ kind: 'none' })

    expect(
      heroFollowUp({ slug: 'portfolio', file: null, caption: '   ', removeSaved: false, hasSavedCover: true, savedCaption: null })
    ).toEqual({ kind: 'none' })

    expect(heroFollowUp({ slug: 'portfolio', file: null, caption: 'Desk shot', removeSaved: false, hasSavedCover: false, savedCaption: null })).toEqual({
      kind: 'none'
    })
  })
})
