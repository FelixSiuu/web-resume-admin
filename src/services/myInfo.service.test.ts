import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HERO_IMAGE_UPLOAD_TIMEOUT_ERROR, HERO_IMAGE_UPLOAD_TIMEOUT_MS, avatarService, projectService } from './myInfo.service'

const { getMock, postMock, putMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
  deleteMock: vi.fn()
}))

vi.mock('./api', () => ({
  default: {
    get: getMock,
    post: postMock,
    put: putMock,
    delete: deleteMock
  }
}))

const avatarBody = (url: string): BaseVo<AvatarVo> => ({
  isSuccess: true,
  code: 'OK',
  message: 'ok',
  data: { url }
})

describe('avatarService', () => {
  beforeEach(() => {
    getMock.mockReset()
    postMock.mockReset()
    deleteMock.mockReset()
  })

  it('gets /myInfo/avatar as BaseVo<AvatarVo> without a blob response', async () => {
    const response = avatarBody('https://oss.example.com/avatar.png')
    getMock.mockResolvedValueOnce(response)

    await expect(avatarService.getAvatar()).resolves.toEqual(response)

    expect(getMock).toHaveBeenCalledTimes(1)
    expect(getMock).toHaveBeenCalledWith('/myInfo/avatar')
  })

  it('uploads with the avatar multipart field and the same path', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'uploaded', data: null }
    postMock.mockResolvedValueOnce(response)
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })

    await expect(avatarService.uploadAvatar(file)).resolves.toEqual(response)

    expect(postMock).toHaveBeenCalledTimes(1)
    const [url, formData, config] = postMock.mock.calls[0]
    expect(url).toBe('/myInfo/avatar')
    expect(formData).toBeInstanceOf(FormData)
    expect((formData as FormData).get('avatar')).toBe(file)
    expect(config).toEqual({
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  })

  it('deletes /myInfo/avatar with no body', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'deleted', data: null }
    deleteMock.mockResolvedValueOnce(response)

    await expect(avatarService.deleteAvatar()).resolves.toEqual(response)

    expect(deleteMock).toHaveBeenCalledTimes(1)
    expect(deleteMock).toHaveBeenCalledWith('/myInfo/avatar')
  })
})

describe('projectService hero image', () => {
  beforeEach(() => {
    getMock.mockReset()
    postMock.mockReset()
    putMock.mockReset()
    deleteMock.mockReset()
  })

  it('posts the cropped file and an optional JSON caption part without forcing Content-Type', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'Cover uploaded', data: null }
    postMock.mockResolvedValueOnce(response)
    const file = new File(['cover'], 'cover.webp', { type: 'image/webp' })

    await expect(
      projectService.uploadHeroImage('portfolio', file, { caption: ' Desk shot ', captionZhHk: ' 繁體 ', captionZhCn: null })
    ).resolves.toEqual(response)

    expect(postMock).toHaveBeenCalledTimes(1)
    const [url, formData, config] = postMock.mock.calls[0]
    expect(url).toBe('/myInfo/projects/hero-image/portfolio')
    expect(formData).toBeInstanceOf(FormData)
    const body = formData as FormData
    expect(body.get('file')).toBe(file)
    expect(body.get('avatar')).toBeNull()
    const captionPart = body.get('projectImageDto')
    expect(captionPart).toBeInstanceOf(Blob)
    expect((captionPart as Blob).type).toBe('application/json')
    const captionJson = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsText(captionPart as Blob)
    })
    expect(captionJson).toBe(JSON.stringify({ caption: 'Desk shot', captionZhHk: '繁體', captionZhCn: null }))
    expect(config).toEqual({
      timeout: HERO_IMAGE_UPLOAD_TIMEOUT_MS,
      headers: {
        'Content-Type': false
      }
    })
    expect(HERO_IMAGE_UPLOAD_TIMEOUT_MS).toBe(60_000)
  })

  it('reports a hero upload timeout instead of the raw client abort', async () => {
    postMock.mockRejectedValueOnce(new axios.AxiosError('timeout of 60000ms exceeded', 'ECONNABORTED'))
    const file = new File(['cover'], 'cover.png', { type: 'image/png' })

    await expect(projectService.uploadHeroImage('portfolio', file)).rejects.toThrow(HERO_IMAGE_UPLOAD_TIMEOUT_ERROR)
  })

  it('does not post a cover over 5MB or a type the backend rejects', async () => {
    const tooLarge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'screenshot.png', { type: 'image/png' })
    const gif = new File(['gif'], 'cover.gif', { type: 'image/gif' })

    await expect(projectService.uploadHeroImage('portfolio', tooLarge)).rejects.toThrow(
      'Cropping made this image larger than 5MB, even though the file you selected was within the limit. It was not uploaded. Try a smaller image or a different format, such as JPEG.'
    )
    await expect(projectService.uploadHeroImage('portfolio', gif)).rejects.toThrow(/JPG, PNG, or WebP/i)
    expect(postMock).not.toHaveBeenCalled()
  })

  it('omits projectImageDto when every caption language is blank', async () => {
    postMock.mockResolvedValueOnce({ isSuccess: true, code: 'OK', message: 'Cover uploaded', data: null })
    const file = new File(['cover'], 'cover.png', { type: 'image/png' })

    await projectService.uploadHeroImage('portfolio', file, { caption: '   ', captionZhHk: '', captionZhCn: null })

    const body = postMock.mock.calls[0][1] as FormData
    expect(body.get('file')).toBe(file)
    expect(body.get('projectImageDto')).toBeNull()
  })

  it('puts every caption language, including an empty string or null to clear only that language', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'Caption updated', data: null }
    putMock.mockResolvedValue(response)

    await expect(
      projectService.updateHeroCaption('portfolio-2', { caption: 'Desk shot', captionZhHk: '繁體', captionZhCn: '简体' })
    ).resolves.toEqual(response)
    expect(putMock).toHaveBeenNthCalledWith(1, '/myInfo/projects/hero-image/portfolio-2/caption', {
      caption: 'Desk shot',
      captionZhHk: '繁體',
      captionZhCn: '简体'
    })

    await projectService.updateHeroCaption('portfolio', { caption: '', captionZhHk: '繁體', captionZhCn: '简体' })
    expect(putMock).toHaveBeenNthCalledWith(2, '/myInfo/projects/hero-image/portfolio/caption', {
      caption: '',
      captionZhHk: '繁體',
      captionZhCn: '简体'
    })

    await projectService.updateHeroCaption('portfolio', { caption: null, captionZhHk: null, captionZhCn: null })
    expect(putMock).toHaveBeenNthCalledWith(3, '/myInfo/projects/hero-image/portfolio/caption', {
      caption: null,
      captionZhHk: null,
      captionZhCn: null
    })
  })

  it('deletes the hero image with no body', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'Cover removed', data: null }
    deleteMock.mockResolvedValueOnce(response)

    await expect(projectService.deleteHeroImage('portfolio')).resolves.toEqual(response)

    expect(deleteMock).toHaveBeenCalledTimes(1)
    expect(deleteMock).toHaveBeenCalledWith('/myInfo/projects/hero-image/portfolio')
  })
})
