const MB = 1024 * 1024

/** Selected file and the file posted after cropping share this limit. Compression above 2MB is the backend's job. */
export const MAX_COVER_UPLOAD_BYTES = 5 * MB
/** Default crop ratio (width / height). The aspect slider can change it. */
export const COVER_ASPECT = 16 / 9

export const ALLOWED_COVER_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

export const COVER_TYPE_ERROR = 'Unsupported file format. Please upload JPG, PNG, or WebP.'
/** Shown when the file the user selected is over 5MB. This is not the post-crop file. */
export const COVER_SELECTED_TOO_LARGE_ERROR = 'The file you selected is larger than 5MB and was not uploaded. Choose a smaller image.'
/** Shown when a valid original grows past 5MB in antd-img-crop's canvas export. */
export const COVER_CROP_TOO_LARGE_ERROR =
  'Cropping made this image larger than 5MB, even though the file you selected was within the limit. It was not uploaded. Try a smaller image or a different format, such as JPEG.'

export interface CoverValidationResult {
  isValid: boolean
  errorMessage?: string
}

type CoverMime = 'image/jpeg' | 'image/png' | 'image/webp'

const extensionOf = (name: string) => {
  const match = /\.([a-z0-9]+)$/i.exec(name.trim())
  return match?.[1].toLowerCase() ?? ''
}

const mimeForExtension = (extension: string): CoverMime | null => {
  if (extension === 'png') return 'image/png'
  if (extension === 'webp') return 'image/webp'
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg'
  return null
}

const normalizedType = (type: string) => (type === 'image/jpg' ? 'image/jpeg' : type)

const typeError = (file: File): CoverValidationResult | null => {
  const mime = mimeForExtension(extensionOf(file.name))
  const fileType = normalizedType(file.type)
  const mimeOk = mime !== null && (fileType === '' || fileType === mime)
  if (mimeOk) return null
  return { isValid: false, errorMessage: COVER_TYPE_ERROR }
}

/** Type and size check for the file the user selected, before the crop modal opens. */
export const validateProjectCoverFile = (file: File): CoverValidationResult => {
  const invalidType = typeError(file)
  if (invalidType) return invalidType

  if (file.size > MAX_COVER_UPLOAD_BYTES) {
    return { isValid: false, errorMessage: COVER_SELECTED_TOO_LARGE_ERROR }
  }

  return { isValid: true }
}

/**
 * Check the file that will be POSTed after antd-img-crop's canvas export.
 * A tightly compressed PNG can grow past 5MB when re-encoded as a lossless PNG.
 * This does not compress or change the file. The size message is not the selected-file message.
 */
export const validateCoverUploadFile = (file: File): CoverValidationResult => {
  const invalidType = typeError(file)
  if (invalidType) return invalidType

  if (file.size > MAX_COVER_UPLOAD_BYTES) {
    return { isValid: false, errorMessage: COVER_CROP_TOO_LARGE_ERROR }
  }

  return { isValid: true }
}
