import { beforeEach, describe, expect, it, vi } from 'vitest'
import { avatarService } from './myInfo.service'

const { getMock, postMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  deleteMock: vi.fn()
}))

vi.mock('./api', () => ({
  default: {
    get: getMock,
    post: postMock,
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
