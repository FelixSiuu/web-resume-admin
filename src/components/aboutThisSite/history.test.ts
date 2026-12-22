import { afterEach, describe, expect, it } from 'vitest'
import { hasPreviousPage } from './history'

describe('hasPreviousPage', () => {
  afterEach(() => {
    window.history.replaceState(null, '')
  })

  it('is false on a direct visit with history idx 0', () => {
    window.history.replaceState({ idx: 0 }, '')
    expect(hasPreviousPage()).toBe(false)
  })

  it('is true when Next.js history idx is greater than 0', () => {
    window.history.replaceState({ idx: 3 }, '')
    expect(hasPreviousPage()).toBe(true)
  })
})
