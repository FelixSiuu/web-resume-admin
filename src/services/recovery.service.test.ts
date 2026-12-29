import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recoveryService } from './recovery.service'

const { postMock, deleteMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  deleteMock: vi.fn()
}))

vi.mock('./api', () => ({
  default: {
    post: postMock,
    delete: deleteMock
  }
}))

describe('recoveryService', () => {
  beforeEach(() => {
    postMock.mockReset()
    deleteMock.mockReset()
  })

  it('posts /account/recovery/query-token with the username', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'sent', data: { cd: 60 } }
    postMock.mockResolvedValueOnce(response)

    await expect(recoveryService.sendQueryToken({ username: 'felix' })).resolves.toEqual(response)
    expect(postMock).toHaveBeenCalledWith('/account/recovery/query-token', { username: 'felix' })
  })

  it('posts /account/recovery/query with the query code', async () => {
    const response = {
      isSuccess: true,
      code: 'OK',
      message: 'found',
      data: {
        username: 'felix',
        deletedAt: '2026-12-23T08:00:00Z',
        permanentlyDeleteTime: '2027-01-22T08:00:00Z',
        expiresInSeconds: 840
      }
    }
    postMock.mockResolvedValueOnce(response)

    await expect(recoveryService.queryDeletedAccount({ code: 'AbC123' })).resolves.toEqual(response)
    expect(postMock).toHaveBeenCalledWith('/account/recovery/query', { code: 'AbC123' })
  })

  it('posts /account/recovery/restore with the query code', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'restored', data: null }
    postMock.mockResolvedValueOnce(response)

    await expect(recoveryService.restore({ code: 'AbC123' })).resolves.toEqual(response)
    expect(postMock).toHaveBeenCalledWith('/account/recovery/restore', { code: 'AbC123' })
  })

  it('posts /account/recovery/permanent-delete-token with the query code', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'sent', data: { cd: 60 } }
    postMock.mockResolvedValueOnce(response)

    await expect(recoveryService.sendPermanentDeleteToken({ code: 'AbC123' })).resolves.toEqual(response)
    expect(postMock).toHaveBeenCalledWith('/account/recovery/permanent-delete-token', { code: 'AbC123' })
  })

  it('deletes /account/recovery/permanent-delete with both codes in the JSON body', async () => {
    const response = { isSuccess: true, code: 'OK', message: 'deleted', data: null }
    deleteMock.mockResolvedValueOnce(response)

    await expect(
      recoveryService.permanentlyDelete({ code: 'AbC123', permanentDeleteCode: 'XyZ789' })
    ).resolves.toEqual(response)
    expect(deleteMock).toHaveBeenCalledWith('/account/recovery/permanent-delete', {
      data: { code: 'AbC123', permanentDeleteCode: 'XyZ789' }
    })
  })
})
