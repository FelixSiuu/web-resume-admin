export type CoverDraft = {
  file: File | null
  caption: string
  removeSaved: boolean
}

export type HeroFollowUp =
  | { kind: 'upload'; slug: string; file: File; caption?: string }
  | { kind: 'delete'; slug: string }
  | { kind: 'caption'; slug: string; caption: string | null }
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

const normalizedCaption = (value: string | null | undefined) => (typeof value === 'string' ? value.trim() : '')

/**
 * After the project save succeeds:
 * a stored file is uploaded (caption rides along, no caption PUT),
 * a pending remove is deleted (no caption PUT),
 * and a caption change on an existing cover is a caption-only PUT.
 * Create has no saved cover, so a caption without a file does nothing.
 */
export const heroFollowUp = ({
  slug,
  file,
  caption,
  removeSaved,
  hasSavedCover,
  savedCaption
}: CoverDraft & { slug: string; hasSavedCover: boolean; savedCaption?: string | null }): HeroFollowUp => {
  if (file) {
    const trimmed = caption.trim()
    return trimmed ? { kind: 'upload', slug, file, caption: trimmed } : { kind: 'upload', slug, file }
  }
  if (removeSaved) return { kind: 'delete', slug }
  if (!hasSavedCover) return { kind: 'none' }

  const next = caption.trim()
  if (next === normalizedCaption(savedCaption)) return { kind: 'none' }
  return { kind: 'caption', slug, caption: next }
}
