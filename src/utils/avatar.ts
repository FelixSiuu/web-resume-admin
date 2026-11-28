const MB = 1024 * 1024

export const MAX_AVATAR_SIZE = 2 * MB
export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png'] as const
export const ALLOWED_AVATAR_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const
/**
 * Canvas JPEG quality passed to toBlob. 1 re-encodes near-losslessly and inflates a
 * compressed photo; 0.85 stays visually clean without that jump. PNG export ignores this.
 */
export const JPEG_AVATAR_QUALITY = 0.90

export interface AvatarValidationResult {
  isValid: boolean
  errorMessage?: string
}

const avatarExtension = (name: string) => {
  const match = /\.([a-z0-9]+)$/i.exec(name.trim())
  return match?.[1].toLowerCase() ?? ''
}

const expectedMime = (extension: string): (typeof ALLOWED_AVATAR_TYPES)[number] | null => {
  if (!(ALLOWED_AVATAR_EXTENSIONS as readonly string[]).includes(extension)) return null
  return extension === 'png' ? 'image/png' : 'image/jpeg'
}

export const validateAvatarFile = (file: File): AvatarValidationResult => {
  const extension = avatarExtension(file.name)
  const mime = expectedMime(extension)
  const mimeOk = mime !== null && (file.type === '' || file.type === mime)

  if (!mimeOk) {
    return {
      isValid: false,
      errorMessage: 'Unsupported file format. Please upload JPG, JPEG, or PNG.'
    }
  }

  if (file.size > MAX_AVATAR_SIZE) {
    return {
      isValid: false,
      errorMessage: 'Image size must be 2MB or less.'
    }
  }

  return { isValid: true }
}

const readImageDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read selected image'))
    reader.readAsDataURL(file)
  })

const loadImageElement = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Failed to decode selected image'))
    image.src = src
  })

export const cropAvatarToSquare = async (file: File): Promise<File> => {
  const dataUrl = await readImageDataUrl(file)
  const image = await loadImageElement(dataUrl)
  const edge = Math.min(image.width, image.height)
  const offsetX = (image.width - edge) / 2
  const offsetY = (image.height - edge) / 2

  const canvas = document.createElement('canvas')
  canvas.width = edge
  canvas.height = edge

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Failed to prepare image crop context')

  context.drawImage(image, offsetX, offsetY, edge, edge, 0, 0, edge, edge)

  const outputType: (typeof ALLOWED_AVATAR_TYPES)[number] = file.type === 'image/png' || avatarExtension(file.name) === 'png' ? 'image/png' : 'image/jpeg'

  const croppedBlob = await new Promise<Blob>((resolve, reject) => {
    const done = (blob: Blob | null) => {
      if (!blob) {
        reject(new Error('Failed to convert cropped image'))
        return
      }
      resolve(blob)
    }

    if (outputType === 'image/jpeg') {
      canvas.toBlob(done, outputType, JPEG_AVATAR_QUALITY)
      return
    }

    canvas.toBlob(done, outputType)
  })

  return new File([croppedBlob], file.name, {
    type: outputType,
    lastModified: Date.now()
  })
}