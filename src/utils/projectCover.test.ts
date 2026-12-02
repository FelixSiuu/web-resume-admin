import { describe, expect, it } from 'vitest'
import { COVER_CROP_TOO_LARGE_ERROR, COVER_SELECTED_TOO_LARGE_ERROR, COVER_TYPE_ERROR, MAX_COVER_UPLOAD_BYTES, validateCoverUploadFile, validateProjectCoverFile } from './projectCover'

const createFile = (type: string, size: number, name: string) => new File([new Uint8Array(size)], name, { type })

describe('validateProjectCoverFile', () => {
  it('accepts JPG, JPEG, PNG, and WebP at the 5MB limit', () => {
    expect(validateProjectCoverFile(createFile('image/jpeg', MAX_COVER_UPLOAD_BYTES, 'cover.jpg')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/jpeg', 1024, 'cover.jpeg')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/jpg', 1024, 'cover.jpg')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('', 1024, 'cover.WEBP')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/png', 1024, 'cover.png')).isValid).toBe(true)
    expect(validateProjectCoverFile(createFile('image/webp', 1024, 'cover.webp')).isValid).toBe(true)
  })

  it('rejects GIF and a mime that does not match the extension', () => {
    expect(validateProjectCoverFile(createFile('image/gif', 1024, 'cover.gif')).isValid).toBe(false)
    expect(validateProjectCoverFile(createFile('image/webp', 1024, 'cover.jpg')).errorMessage).toBe(COVER_TYPE_ERROR)
  })

  it('rejects a selected file larger than 5MB with the selected-file message', () => {
    const result = validateProjectCoverFile(createFile('image/png', MAX_COVER_UPLOAD_BYTES + 1, 'huge.png'))

    expect(result).toEqual({ isValid: false, errorMessage: COVER_SELECTED_TOO_LARGE_ERROR })
    expect(result.errorMessage).not.toBe(COVER_CROP_TOO_LARGE_ERROR)
  })
})

describe('validateCoverUploadFile', () => {
  it('accepts a JPG, PNG, or WebP file at the 5MB limit', () => {
    expect(validateCoverUploadFile(createFile('image/jpeg', MAX_COVER_UPLOAD_BYTES, 'cover.jpg')).isValid).toBe(true)
    expect(validateCoverUploadFile(createFile('image/png', MAX_COVER_UPLOAD_BYTES, 'cover.png')).isValid).toBe(true)
    expect(validateCoverUploadFile(createFile('image/webp', 1024, 'cover.webp')).isValid).toBe(true)
  })

  it('rejects a cropped export over 5MB with a message that is not the selected-file message', () => {
    const file = createFile('image/png', MAX_COVER_UPLOAD_BYTES + 1, 'screenshot.png')
    const result = validateCoverUploadFile(file)

    expect(result).toEqual({ isValid: false, errorMessage: COVER_CROP_TOO_LARGE_ERROR })
    expect(result.errorMessage).not.toContain('The file you selected is larger than 5MB')
    expect(file.type).toBe('image/png')
    expect(file.size).toBe(MAX_COVER_UPLOAD_BYTES + 1)
  })

  it('rejects a type the backend does not accept', () => {
    expect(validateCoverUploadFile(createFile('image/gif', 1024, 'cover.gif')).errorMessage).toBe(COVER_TYPE_ERROR)
  })
})
