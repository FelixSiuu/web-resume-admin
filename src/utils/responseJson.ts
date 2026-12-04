/**
 * Pretty-print a JSON response for Overview Execute.
 * An object from the HTTP client is used as-is. A string body is parsed first.
 * Indentation is only between JSON tokens. String values stay contiguous.
 */
export function formatResponseJson(body: unknown): string {
  const value = typeof body === 'string' ? JSON.parse(body) : body
  if (typeof value === 'undefined') {
    throw new SyntaxError('Response was not JSON')
  }

  const text = JSON.stringify(value, null, 2)
  if (typeof text !== 'string') {
    throw new SyntaxError('Response was not JSON')
  }

  return text
}
