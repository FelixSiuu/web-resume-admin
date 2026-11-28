import { afterEach, describe, expect, it, vi } from 'vitest'
import { cropAvatarToSquare, JPEG_AVATAR_QUALITY, MAX_AVATAR_SIZE, validateAvatarFile } from './avatar'

const createFile = (type: string, size: number, name = 'avatar-file') => {
  const content = 'a'.repeat(size)
  return new File([content], name, { type })
}

describe('validateAvatarFile', () => {
  it('rejects unsupported format', () => {
    const file = createFile('application/pdf', 1000, 'avatar.pdf')
    const result = validateAvatarFile(file)

    expect(result.isValid).toBe(false)
    expect(result.errorMessage).toMatch(/Unsupported file format/i)
  })

  it('rejects file larger than 2MB', () => {
    const file = createFile('image/png', MAX_AVATAR_SIZE + 1, 'avatar.png')
    const result = validateAvatarFile(file)

    expect(result.isValid).toBe(false)
    expect(result.errorMessage).toMatch(/2MB or less/i)
  })

  it('accepts valid file', () => {
    const file = createFile('image/jpeg', 1024, 'avatar.jpg')
    const result = validateAvatarFile(file)

    expect(result.isValid).toBe(true)
    expect(result.errorMessage).toBeUndefined()
  })

  it('accepts both jpg and jpeg extensions as image/jpeg', () => {
    expect(validateAvatarFile(createFile('image/jpeg', 1024, 'avatar.jpg')).isValid).toBe(true)
    expect(validateAvatarFile(createFile('image/jpeg', 1024, 'avatar.jpeg')).isValid).toBe(true)
    expect(validateAvatarFile(createFile('image/jpeg', 1024, 'avatar.JPEG')).isValid).toBe(true)
    expect(validateAvatarFile(createFile('', 1024, 'avatar.jpeg')).isValid).toBe(true)
  })

  it('accepts png and rejects webp', () => {
    expect(validateAvatarFile(createFile('image/png', 1024, 'avatar.png')).isValid).toBe(true)
    expect(validateAvatarFile(createFile('image/webp', 1024, 'avatar.webp')).isValid).toBe(false)
    expect(validateAvatarFile(createFile('image/webp', 1024, 'avatar.jpg')).isValid).toBe(false)
  })
})

describe('cropAvatarToSquare', () => {
  const originalCreateElement = document.createElement.bind(document)

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  const stubImage = (width: number, height: number) => {
    class StubImage {
      width = width
      height = height
      onload: (() => void) | null = null
      onerror: (() => void) | null = null

      set src(_value: string) {
        this.onload?.()
      }
    }

    vi.stubGlobal('Image', StubImage)
  }

  const stubCanvas = () => {
    const toBlob = vi.fn((callback: BlobCallback, type?: string) => {
      callback(new Blob(['cropped'], { type: type || 'image/png' }))
    })
    const drawImage = vi.fn()

    vi.spyOn(document, 'createElement').mockImplementation((tagName: string, options?: ElementCreationOptions) => {
      if (tagName.toLowerCase() === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => ({ drawImage }),
          toBlob
        } as unknown as HTMLCanvasElement
      }

      return originalCreateElement(tagName, options)
    })

    return { toBlob, drawImage }
  }

  it('re-encodes a cropped JPEG at quality 0.85 and keeps the jpeg type', async () => {
    stubImage(400, 300)
    const { toBlob, drawImage } = stubCanvas()
    const file = createFile('image/jpeg', 128, 'photo.jpeg')

    const cropped = await cropAvatarToSquare(file)

    expect(drawImage).toHaveBeenCalledWith(expect.any(Object), 50, 0, 300, 300, 0, 0, 300, 300)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', JPEG_AVATAR_QUALITY)
    expect(JPEG_AVATAR_QUALITY).toBe(0.85)
    expect(cropped.type).toBe('image/jpeg')
    expect(cropped.name).toBe('photo.jpeg')
  })

  it('re-encodes a cropped PNG as PNG without a quality argument', async () => {
    stubImage(300, 500)
    const { toBlob } = stubCanvas()
    const file = createFile('image/png', 128, 'photo.png')

    const cropped = await cropAvatarToSquare(file)

    expect(toBlob).toHaveBeenCalledTimes(1)
    expect(toBlob.mock.calls[0]).toHaveLength(2)
    expect(toBlob.mock.calls[0][1]).toBe('image/png')
    expect(cropped.type).toBe('image/png')
    expect(cropped.name).toBe('photo.png')
  })
})