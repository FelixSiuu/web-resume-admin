import type { ProjectImageDto } from '@/services/myInfo.service'

export type CoverDraft = {
  file: File | null
  caption: string
  captionZhHk: string
  captionZhCn: string
  removeSaved: boolean
}

export type HeroFollowUp =
  | { kind: 'upload'; slug: string; file: File; image?: ProjectImageDto }
  | { kind: 'delete'; slug: string }
  | { kind: 'caption'; slug: string; image: ProjectImageDto }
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

const emptyToNull = (value: string) => {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Upload stores the JSON as given, so a blank language is null rather than "".
 * The part is omitted only when every language is blank.
 */
const uploadImage = (caption: string, captionZhHk: string, captionZhCn: string): ProjectImageDto | undefined => {
  const image: ProjectImageDto = {
    caption: emptyToNull(caption),
    captionZhHk: emptyToNull(captionZhHk),
    captionZhCn: emptyToNull(captionZhCn)
  }
  if (!image.caption && !image.captionZhHk && !image.captionZhCn) return undefined
  return image
}

/** Caption PUT keeps a cleared field as "" so that language is cleared and the others stay. */
const captionImage = (caption: string, captionZhHk: string, captionZhCn: string): ProjectImageDto => ({
  caption: caption.trim(),
  captionZhHk: captionZhHk.trim(),
  captionZhCn: captionZhCn.trim()
})

const captionChanged = (next: string, saved: string | null | undefined) => next.trim() !== normalizedCaption(saved)

/**
 * After the project save succeeds:
 * a stored file is uploaded (all caption languages ride along, no caption PUT),
 * a pending remove is deleted (no caption PUT),
 * and a caption change on an existing cover is a caption-only PUT of all three languages.
 * Create has no saved cover, so captions without a file do nothing.
 */
export const heroFollowUp = ({
  slug,
  file,
  caption,
  captionZhHk,
  captionZhCn,
  removeSaved,
  hasSavedCover,
  savedCaption,
  savedCaptionZhHk,
  savedCaptionZhCn
}: CoverDraft & {
  slug: string
  hasSavedCover: boolean
  savedCaption?: string | null
  savedCaptionZhHk?: string | null
  savedCaptionZhCn?: string | null
}): HeroFollowUp => {
  if (file) {
    const image = uploadImage(caption, captionZhHk, captionZhCn)
    return image ? { kind: 'upload', slug, file, image } : { kind: 'upload', slug, file }
  }
  if (removeSaved) return { kind: 'delete', slug }
  if (!hasSavedCover) return { kind: 'none' }

  const changed =
    captionChanged(caption, savedCaption) || captionChanged(captionZhHk, savedCaptionZhHk) || captionChanged(captionZhCn, savedCaptionZhCn)
  if (!changed) return { kind: 'none' }
  return { kind: 'caption', slug, image: captionImage(caption, captionZhHk, captionZhCn) }
}
