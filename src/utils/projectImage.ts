export type CoverDraft = {
  file: File | null
  caption: string
  removeSaved: boolean
}

export type HeroFollowUp =
  | { kind: 'upload'; slug: string; file: File; caption?: string }
  | { kind: 'delete'; slug: string }
  | { kind: 'none' }

/** A missing, null, or blank url is no cover. Caption is optional and may be null. */
export const projectImageFrom = (
  image: ProjectImageVo | null | undefined,
  fallbackAlt: string
): { url: string; alt: string } | null => {
  if (!image || typeof image.url !== 'string') return null
  const url = image.url.trim()
  if (!url) return null
  const caption = typeof image.caption === 'string' ? image.caption.trim() : ''
  return { url, alt: caption || fallbackAlt }
}

/**
 * Hero upload runs only after the project save succeeds, and only when a cropped
 * file is still stored in the browser. Caption-only edits do not call hero-image.
 * Removing a saved cover deletes it after the project save, using the saved slug.
 */
export const heroFollowUp = ({ slug, file, caption, removeSaved }: CoverDraft & { slug: string }): HeroFollowUp => {
  if (file) {
    const trimmed = caption.trim()
    return trimmed ? { kind: 'upload', slug, file, caption: trimmed } : { kind: 'upload', slug, file }
  }
  if (removeSaved) return { kind: 'delete', slug }
  return { kind: 'none' }
}
