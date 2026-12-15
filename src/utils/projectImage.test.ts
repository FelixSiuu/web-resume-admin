import { describe, expect, it } from 'vitest'
import { heroFollowUp, projectImageFrom } from './projectImage'

const file = new File(['cover'], 'cover.png', { type: 'image/png' })

const cover = {
  url: 'https://cdn.example.com/hero.webp',
  captionZhHk: null,
  captionZhCn: null
}

const blankCaptions = {
  captionZhHk: '',
  captionZhCn: ''
}

describe('projectImageFrom', () => {
  it('reads url and caption from heroImage and keeps the English caption as alt', () => {
    expect(projectImageFrom({ ...cover, url: ' https://cdn.example.com/hero.webp ', caption: ' Launch ', captionZhHk: '繁體' }, 'Portfolio')).toEqual({
      url: 'https://cdn.example.com/hero.webp',
      alt: 'Launch'
    })
  })

  it('treats a missing, null, or blank cover as no image', () => {
    expect(projectImageFrom(undefined, 'Portfolio')).toBeNull()
    expect(projectImageFrom(null, 'Portfolio')).toBeNull()
    expect(projectImageFrom({ ...cover, url: '   ', caption: 'Launch' }, 'Portfolio')).toBeNull()
  })

  it('uses the fallback alt when caption is null or blank', () => {
    expect(projectImageFrom({ ...cover, caption: null }, 'Portfolio')?.alt).toBe('Portfolio')
    expect(projectImageFrom({ ...cover, caption: '  ' }, 'Portfolio')?.alt).toBe('Portfolio')
  })
})

describe('heroFollowUp', () => {
  it('uploads the stored file with every caption language and does not also plan a caption PUT', () => {
    expect(
      heroFollowUp({
        slug: 'portfolio-2',
        file,
        caption: ' Desk shot ',
        captionZhHk: ' 繁體 ',
        captionZhCn: '',
        removeSaved: true,
        hasSavedCover: true,
        savedCaption: 'Old',
        savedCaptionZhHk: '舊',
        savedCaptionZhCn: '旧'
      })
    ).toEqual({
      kind: 'upload',
      slug: 'portfolio-2',
      file,
      image: { caption: 'Desk shot', captionZhHk: '繁體', captionZhCn: null }
    })
  })

  it('omits the caption part when every language on the stored file is blank', () => {
    expect(
      heroFollowUp({ slug: 'portfolio', file, caption: '   ', ...blankCaptions, captionZhCn: '  ', removeSaved: false, hasSavedCover: false, savedCaption: null })
    ).toEqual({
      kind: 'upload',
      slug: 'portfolio',
      file
    })
  })

  it('still uploads when only a Chinese caption is set', () => {
    expect(
      heroFollowUp({
        slug: 'portfolio',
        file,
        caption: ' ',
        captionZhHk: '',
        captionZhCn: ' 简体 ',
        removeSaved: false,
        hasSavedCover: false
      })
    ).toEqual({
      kind: 'upload',
      slug: 'portfolio',
      file,
      image: { caption: null, captionZhHk: null, captionZhCn: '简体' }
    })
  })

  it('deletes a pending remove without a caption PUT', () => {
    expect(
      heroFollowUp({ slug: 'portfolio-2', file: null, caption: '', ...blankCaptions, removeSaved: true, hasSavedCover: true, savedCaption: 'Launch' })
    ).toEqual({
      kind: 'delete',
      slug: 'portfolio-2'
    })
  })

  it('plans a caption PUT of all three languages when any saved caption changed', () => {
    expect(
      heroFollowUp({
        slug: 'portfolio-2',
        file: null,
        caption: ' Desk shot ',
        captionZhHk: '繁體',
        captionZhCn: '简体',
        removeSaved: false,
        hasSavedCover: true,
        savedCaption: 'Launch',
        savedCaptionZhHk: '繁體',
        savedCaptionZhCn: '简体'
      })
    ).toEqual({ kind: 'caption', slug: 'portfolio-2', image: { caption: 'Desk shot', captionZhHk: '繁體', captionZhCn: '简体' } })

    expect(
      heroFollowUp({
        slug: 'portfolio',
        file: null,
        caption: 'Launch',
        captionZhHk: '',
        captionZhCn: '简体',
        removeSaved: false,
        hasSavedCover: true,
        savedCaption: 'Launch',
        savedCaptionZhHk: '繁體',
        savedCaptionZhCn: '简体'
      })
    ).toEqual({ kind: 'caption', slug: 'portfolio', image: { caption: 'Launch', captionZhHk: '', captionZhCn: '简体' } })

    expect(
      heroFollowUp({ slug: 'portfolio', file: null, caption: '', ...blankCaptions, removeSaved: false, hasSavedCover: true, savedCaption: 'Launch' })
    ).toEqual({ kind: 'caption', slug: 'portfolio', image: { caption: '', captionZhHk: '', captionZhCn: '' } })

    expect(
      heroFollowUp({
        slug: 'portfolio',
        file: null,
        caption: 'Launch',
        captionZhHk: '繁體',
        captionZhCn: '简体',
        removeSaved: false,
        hasSavedCover: true,
        savedCaption: 'Launch',
        savedCaptionZhHk: '繁體',
        savedCaptionZhCn: '简体'
      })
    ).toEqual({ kind: 'none' })

    expect(
      heroFollowUp({ slug: 'portfolio', file: null, caption: '   ', ...blankCaptions, removeSaved: false, hasSavedCover: true, savedCaption: null })
    ).toEqual({ kind: 'none' })

    expect(
      heroFollowUp({ slug: 'portfolio', file: null, caption: 'Desk shot', ...blankCaptions, removeSaved: false, hasSavedCover: false, savedCaption: null })
    ).toEqual({
      kind: 'none'
    })
  })
})
