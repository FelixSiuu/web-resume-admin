import { describe, expect, it } from 'vitest'
import { withLanguageFields } from './localizedFields'

type Row = {
  paragraph: string
  paragraphZhHk: string | null
  paragraphZhCn: string | null
}

const keys = ['paragraphZhHk', 'paragraphZhCn'] as const

describe('withLanguageFields', () => {
  it('keeps both Chinese values when the edit only changes English', () => {
    const existing: Row = {
      paragraph: 'Hello',
      paragraphZhHk: '你好',
      paragraphZhCn: '你好'
    }
    const edited: Row = {
      ...existing,
      paragraph: 'Hello there'
    }

    expect(withLanguageFields(existing, edited, keys)).toEqual(edited)
  })

  it('keeps a loaded Chinese value when that field is missing from the edit', () => {
    const existing: Row = {
      paragraph: 'Hello',
      paragraphZhHk: '繁體',
      paragraphZhCn: null
    }
    const edited = {
      paragraph: 'Hello'
    } as Row

    expect(withLanguageFields(existing, edited, keys)).toEqual({
      paragraph: 'Hello',
      paragraphZhHk: '繁體',
      paragraphZhCn: null
    })
  })

  it('sends null for an unfilled language and does not copy English or the other Chinese value', () => {
    const edited = {
      paragraph: 'Only English',
      paragraphZhHk: null
    } as Row

    expect(withLanguageFields(undefined, edited, keys)).toEqual({
      paragraph: 'Only English',
      paragraphZhHk: null,
      paragraphZhCn: null
    })
  })

  it('lets an explicit empty edit overwrite that language only', () => {
    const existing: Row = {
      paragraph: 'Hello',
      paragraphZhHk: '繁體',
      paragraphZhCn: '简体'
    }
    const edited: Row = {
      ...existing,
      paragraphZhHk: ''
    }

    expect(withLanguageFields(existing, edited, keys)).toEqual({
      paragraph: 'Hello',
      paragraphZhHk: '',
      paragraphZhCn: '简体'
    })
  })
})
