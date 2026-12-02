import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_COVER_EDGE, MAX_COVER_OUTPUT_BYTES, MAX_COVER_SOURCE_BYTES, prepareProjectCover, validateProjectCoverFile } from './projectCover'

const createFile = (type: string, size: number, name: string) => new File([new Uint8Array(size)], name, { type })

describe('validateProjectCoverFile', () => {
  it('accepts JPG, JPEG, PNG, and WebP', () => {
    expect(validateProjectCoverFile(createFile('image/jpeg', 1024, 'cover.jpg')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/jpeg', 1024, 'cover.jpeg')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/jpg', 1024, 'cover.jpg')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('', 1024, 'cover.WEBP')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/png', 1024, 'cover.png')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/webp', MAX_COVER_SOURCE_BYTES, 'cover.webp')).isValid).toBe(true)
  })

  it('rejects GIF and a mime that does not match the extension', () => {
    expect(validateProjectCoverFile(createFile('image/gif', 1024, 'cover.gif')).isValid).toBe(false)
    expect(validateProjectCoverFile(createFile('image/webp', 1024, 'cover.jpg')).errorMessage).toMatch(/JPG, PNG, or WebP/i)
  })

  it('rejects an original larger than 10MB before cropping', () => {
    const result = validateProjectCoverFile(createFile('image/jpeg', MAX_COVER_SOURCE_BYTES + 1, 'huge.jpg'))

    expect(result.isValid).toBe(false)
    expect(result.errorMessage).toMatch(/larger than 10MB/i)
    expect(result.errorMessage).toMatch(/before cropping/i)
  })
})

describe('prepareProjectCover', () => {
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

  const stubCanvas = (sizes: number[] | ((call: number) => number)) => {
    const recorded: Array<{ width: number; height: number; type?: string; quality?: number }> = []
    let call = 0

    vi.spyOn(document, 'createElement').mockImplementation((tagName: string, options?: ElementCreationOptions) => {
      if (tagName.toLowerCase() !== 'canvas') return originalCreateElement(tagName, options)

      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage: vi.fn(),
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high'
        }),
        toBlob(callback: BlobCallback, type?: string, quality?: number) {
          call += 1
          recorded.push({ width: this.width, height: this.height, type, quality })
          const bytes = typeof sizes === 'function' ? sizes(call) : (sizes[call - 1] ?? sizes[sizes.length - 1])
          callback(new Blob([new Uint8Array(bytes)], { type: type || 'image/png' }))
        }
      }

      return canvas as unknown as HTMLCanvasElement
    })

    return recorded
  }

  it('keeps a cover that is already within 1920px and 2MB', async () => {
    stubImage(800, 450)
    const recorded = stubCanvas([1200])

    const prepared = await prepareProjectCover(createFile('image/webp', 1200, 'hero.webp'))

    expect(recorded).toEqual([{ width: 800, height: 450, type: 'image/webp', quality: 0.92 }])
    expect(prepared.type).toBe('image/webp')
    expect(prepared.name).toBe('hero.webp')
    expect(prepared.size).toBeLessThanOrEqual(MAX_COVER_OUTPUT_BYTES)
    expect(Math.max(recorded[0].width, recorded[0].height)).toBeLessThanOrEqual(MAX_COVER_EDGE)
  })

  it('downscales the longest side to 1920 before encoding', async () => {
    stubImage(4000, 1000)
    const recorded = stubCanvas([1000])

    await prepareProjectCover(createFile('image/jpeg', 1000, 'wide.jpeg'))

    expect(recorded[0]).toMatchObject({ width: 1920, height: 480, type: 'image/jpeg', quality: 0.92 })
  })

  it('lowers JPEG quality until the file is within 2MB', async () => {
    stubImage(3000, 2000)
    const recorded = stubCanvas((call) => (call === 1 ? MAX_COVER_OUTPUT_BYTES + 1 : 1000))

    const prepared = await prepareProjectCover(createFile('image/jpeg', 1000, 'photo.jpg'))

    expect(recorded[0]).toMatchObject({ width: 1920, height: 1280, quality: 0.92 })
    expect(recorded[1]).toMatchObject({ width: 1920, height: 1280, quality: 0.84 })
    expect(prepared.size).toBeLessThanOrEqual(MAX_COVER_OUTPUT_BYTES)
    expect(prepared.type).toBe('image/jpeg')
    expect(prepared.name).toBe('photo.jpg')
  })

  it('scales a PNG down without a quality argument when it is still over 2MB', async () => {
    stubImage(1920, 1080)
    const recorded = stubCanvas((call) => (call === 1 ? MAX_COVER_OUTPUT_BYTES + 20 : 500))

    const prepared = await prepareProjectCover(createFile('image/png', 1000, 'diagram.png'))

    expect(recorded[0]).toEqual({ width: 1920, height: 1080, type: 'image/png', quality: undefined })
    expect(recorded[1].width).toBe(Math.round(1920 * 0.85))
    expect(recorded[1].height).toBe(Math.round(1080 * 0.85))
    expect(recorded[1].quality).toBeUndefined()
    expect(prepared.type).toBe('image/png')
    expect(prepared.size).toBeLessThanOrEqual(MAX_COVER_OUTPUT_BYTES)
  })
})
