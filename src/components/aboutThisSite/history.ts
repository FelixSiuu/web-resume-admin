/** Next.js stores a history index. A direct visit has idx 0 and no in-app previous page. */
export const hasPreviousPage = (): boolean => {
  if (typeof window === 'undefined') return false
  const state = window.history.state as { idx?: unknown } | null
  if (state && typeof state.idx === 'number') return state.idx > 0
  return Boolean(document.referrer)
}
