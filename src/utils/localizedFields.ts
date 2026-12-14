/**
 * Put every language field on a save body.
 * An edited value wins, including null or "".
 * A missing edited value keeps the value already loaded for that field.
 * When neither side has a value, the field is null. Never copy another language into it.
 */
export function withLanguageFields<T extends object, K extends keyof T>(existing: Partial<T> | undefined, edited: T, keys: readonly K[]): T {
  const merged: T = { ...edited }
  for (const key of keys) {
    if (edited[key] !== undefined) {
      merged[key] = (edited[key] ?? null) as T[K]
    } else {
      merged[key] = (existing?.[key] ?? null) as T[K]
    }
  }
  return merged
}
