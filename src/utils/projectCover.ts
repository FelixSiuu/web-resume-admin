const MB = 1024 * 1024

/** Reject originals above this size before the crop modal opens. */
export const MAX_COVER_SOURCE_BYTES = 10 * MB
/** Backend rejects the multipart request and the file above this size (`2 * 1024 * 1024`). */
export const MAX_COVER_OUTPUT_BYTES = 2 * MB
/**
 * Stay under the backend limit with room for the multipart framing.
 * A canvas PNG of a screenshot often lands just under 2MiB and the request then fails.
 */
export const COVER_OUTPUT_BUDGET_BYTES = Math.floor(1.5 * MB)
export const MAX_COVER_EDGE = 1920
/** Default crop ratio (width / height). The aspect slider can change it. */
export const COVER_ASPECT = 16 / 9
/** Same starting JPEG quality as avatar export. Quality 1 inflates an already-compressed photo. */
export const JPEG_COVER_QUALITY = 0.9

export const ALLOWED_COVER_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

const LOSSY_MIN_QUALITY = 0.5
const QUALITY_STEP = 0.08
const SCALE_STEP = 0.85
const MAX_COMPRESS_ATTEMPTS = 16
const ALPHA_SAMPLE_EDGE = 160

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

const canvasContext = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Failed to prepare the cover image.')
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  return { canvas, context }
}

/**
 * True when any sampled pixel is not fully opaque.
 * A failed read is treated as transparent so we do not flatten the image.
 */
const imageHasTransparency = (image: HTMLImageElement) => {
  const longest = Math.max(image.width, image.height)
  const scale = Math.min(1, ALPHA_SAMPLE_EDGE / longest)
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  try {
    const { context } = canvasContext(width, height)
    context.drawImage(image, 0, 0, width, height)
    const pixels = context.getImageData(0, 0, width, height).data
    for (let index = 3; index < pixels.length; index += 4) {
      if (pixels[index] < 255) return true
    }
    return false
  } catch {
    return true
  }
}

const renderCover = (image: HTMLImageElement, width: number, height: number, mime: CoverMime, quality?: number) =>
  new Promise<Blob>((resolve, reject) => {
    let canvas: HTMLCanvasElement
    let context: CanvasRenderingContext2D
    try {
      ;({ canvas, context } = canvasContext(width, height))
    } catch (error) {
      reject(error)
      return
    }

    if (mime === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, width, height)
    }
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
 * antd-img-crop re-encodes the crop with canvas.toBlob. That call ignores quality for PNG,
 * so a 942KB screenshot becomes a multi-megabyte lossless PNG and the 2MB upload is rejected.
 * Opaque covers are JPEG at quality 0.90. Transparency stays in PNG, or moves to WebP if the
 * PNG cannot fit the budget.
 */
export const prepareProjectCover = async (file: File): Promise<File> => {
  const sourceMime = outputMime(file)
  const dataUrl = await readImageDataUrl(file)
  const image = await loadImageElement(dataUrl)

  if (!image.width || !image.height) {
    throw new Error('Failed to read the selected image.')
  }

  const transparent = sourceMime !== 'image/jpeg' && imageHasTransparency(image)
  let mime: CoverMime
  if (sourceMime === 'image/jpeg' || (sourceMime === 'image/png' && !transparent)) {
    mime = 'image/jpeg'
  } else if (sourceMime === 'image/webp') {
    mime = 'image/webp'
  } else {
    mime = 'image/png'
  }
  let quality = mime === 'image/png' ? undefined : JPEG_COVER_QUALITY
  let { width, height } = fitWithinEdge(image.width, image.height)

  for (let attempt = 0; attempt < MAX_COMPRESS_ATTEMPTS; attempt += 1) {
    const blob = await renderCover(image, width, height, mime, quality)
    if (blob.size <= COVER_OUTPUT_BUDGET_BYTES) {
      return new File([blob], fileNameFor(file.name, mime), {
        type: mime,
        lastModified: Date.now()
      })
    }

    if (quality !== undefined && quality - QUALITY_STEP >= LOSSY_MIN_QUALITY) {
      quality = Math.round((quality - QUALITY_STEP) * 100) / 100
      continue
    }

    if (mime === 'image/png') {
      mime = 'image/webp'
      quality = JPEG_COVER_QUALITY
      continue
    }

    const nextWidth = Math.max(1, Math.round(width * SCALE_STEP))
    const nextHeight = Math.max(1, Math.round(height * SCALE_STEP))
    if (nextWidth === width && nextHeight === height) break
    width = nextWidth
    height = nextHeight
    if (mime !== 'image/png') quality = JPEG_COVER_QUALITY
  }

  throw new Error('Unable to compress this cover under 2MB.')
}
