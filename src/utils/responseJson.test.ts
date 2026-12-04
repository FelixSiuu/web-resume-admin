import { describe, expect, it } from 'vitest'
import { formatResponseJson } from './responseJson'

const longUrl = `https://cdn.example.com/${'a'.repeat(180)}.png`

describe('formatResponseJson', () => {
  it('pretty-prints an object the client already parsed', () => {
    const body = { isSuccess: true, code: 'OK', message: 'ok', data: { url: longUrl } }
    const text = formatResponseJson(body)

    expect(text).toBe(JSON.stringify(body, null, 2))
    expect(text).toContain(longUrl)
    expect(text.includes(`${longUrl.slice(0, 40)} `)).toBe(false)
  })

  it('parses a string body before pretty-printing', () => {
    const body = { data: { url: longUrl } }
    expect(formatResponseJson(JSON.stringify(body))).toBe(JSON.stringify(body, null, 2))
  })

  it('rejects a non-JSON string', () => {
    expect(() => formatResponseJson('<html></html>')).toThrow(SyntaxError)
  })
})
