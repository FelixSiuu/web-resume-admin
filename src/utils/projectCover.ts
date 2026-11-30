const MB = 1024 * 1024

/** Reject originals above this size before the crop modal opens. */
export const MAX_COVER_SOURCE_BYTES = 10 * MB
/** Backend still rejects covers above this size. The client compresses to it after crop. */
export const MAX_COVER_OUTPUT_BYTES = 2 * MB
export const MAX_COVER_EDGE = 1920
/** Locked crop ratio (width / height). */
export const COVER_ASPECT = 16 / 9

export const ALLOWED_COVER_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

const LOSSY_START_QUALITY = 0.92
const LOSSY_MIN_QUALITY = 0.5
const QUALITY_STEP = 0.08
const SCALE_STEP = 0.85
const MAX_COMPRESS_ATTEMPTS = 12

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

export const validateProjectCoverFile = (file: File): CoverValidationResult => {
  const mime = mimeForExtension(extensionOf(file.name))
  const fileType = normalizedType(file.type)
  const mimeOk = mime !== null && (fileType === '' || fileType === mime)

  if (!mimeOk) {
    return {
      isValid: false,
      errorMessage: 'Unsupported file format. Please upload JPG, PNG, or WebP.'
    }
  }

  if (file.size > MAX_COVER_SOURCE_BYTES) {
    return {
      isValid: false,
      errorMessage: 'This image is larger than 10MB. Choose a smaller file before cropping.'
    }
  }

  return { isValid: true }
}

const outputMime = (file: File): CoverMime => {
  const fromType = normalizedType(file.type)
  if (fromType === 'image/png' || fromType === 'image/webp' || fromType === 'image/jpeg') return fromType
  return mimeForExtension(extensionOf(file.name)) ?? 'image/jpeg'
}

const fileNameFor = (originalName: string, mime: CoverMime) => {
  const extension = extensionOf(originalName)
  const nextExtension = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : extension === 'jpeg' ? 'jpeg' : 'jpg'
  const base = originalName.replace(/\.[a-z0-9]+$/i, '').trim() || 'cover'
  return `${base}.${nextExtension}`
}

const fitWithinEdge = (width: number, height: number) => {
  const longest = Math.max(width, height)
  if (longest <= MAX_COVER_EDGE) {
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }
  }

  const scale = MAX_COVER_EDGE / longest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  }
}

const readImageDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read the selected image.'))
    reader.readAsDataURL(file)
  })

const loadImageElement = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Failed to read the selected image.'))
    image.src = src
  })

const renderCover = (image: HTMLImageElement, width: number, height: number, mime: CoverMime, quality?: number) =>
  new Promise<Blob>((resolve, reject) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')
    if (!context) {
      reject(new Error('Failed to prepare the cover image.'))
      return
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, width, height)

    const done = (blob: Blob | null) => {
      if (!blob) {
        reject(new Error('Failed to prepare the cover image.'))
        return
      }
      resolve(blob)
    }

    if (quality === undefined) {
      canvas.toBlob(done, mime)
      return
    }

    canvas.toBlob(done, mime, quality)
  })

/**
 * Downscale a cropped cover so the longest side is at most 1920px and the file is at most 2MB.
 * JPG and WebP step quality down first. PNG stays lossless and is scaled down instead.
 */
export const prepareProjectCover = async (file: File): Promise<File> => {
  const mime = outputMime(file)
  const dataUrl = await readImageDataUrl(file)
  const image = await loadImageElement(dataUrl)

  if (!image.width || !image.height) {
    throw new Error('Failed to read the selected image.')
  }

  let { width, height } = fitWithinEdge(image.width, image.height)
  let quality = mime === 'image/png' ? undefined : LOSSY_START_QUALITY

  for (let attempt = 0; attempt < MAX_COMPRESS_ATTEMPTS; attempt += 1) {
    const blob = await renderCover(image, width, height, mime, quality)
    if (blob.size <= MAX_COVER_OUTPUT_BYTES) {
      return new File([blob], fileNameFor(file.name, mime), {
        type: mime,
        lastModified: Date.now()
      })
    }

    if (quality !== undefined && quality - QUALITY_STEP >= LOSSY_MIN_QUALITY) {
      quality = Math.round((quality - QUALITY_STEP) * 100) / 100
      continue
    }

    const nextWidth = Math.max(1, Math.round(width * SCALE_STEP))
    const nextHeight = Math.max(1, Math.round(height * SCALE_STEP))
    if (nextWidth === width && nextHeight === height) break
    width = nextWidth
    height = nextHeight
  }

  throw new Error('Unable to compress this cover under 2MB.')
}
