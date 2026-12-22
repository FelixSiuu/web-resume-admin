import axios from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { executePublicGet } from './publicApi.service'

const { apiGetMock } = vi.hoisted(() => ({
  apiGetMock: vi.fn()
}))

vi.mock('./api', () => ({
  default: {
    get: (...args: unknown[]) => apiGetMock(...args)
  }
}))

describe('executePublicGet', () => {
  it('pretty-prints an object response', async () => {
    const body = { isSuccess: true, code: 'OK', message: 'ok', data: { url: 'https://cdn.example.com/avatar.png' } }
    apiGetMock.mockResolvedValueOnce(body)

    await expect(executePublicGet('http://localhost:8080/api/v1/public/felix/avatar')).resolves.toBe(JSON.stringify(body, null, 2))
    expect(apiGetMock).toHaveBeenCalledWith('http://localhost:8080/api/v1/public/felix/avatar', { skipUiLanguage: true })
  })

  it('asks the shared client to skip the admin UI language', async () => {
    const body = { isSuccess: true, code: 'OK', message: 'ok', data: [] }
    apiGetMock.mockResolvedValueOnce(body)

    await executePublicGet('http://localhost:8080/api/v1/public/felix/projects?featured=true')

    expect(apiGetMock).toHaveBeenCalledWith('http://localhost:8080/api/v1/public/felix/projects?featured=true', {
      skipUiLanguage: true
    })
  })

  it('pretty-prints a string body', async () => {
    const body = { isSuccess: true, code: 'OK', message: 'ok', data: [] }
    apiGetMock.mockResolvedValueOnce(JSON.stringify(body))

    await expect(executePublicGet('http://localhost:8080/api/v1/public/felix/about')).resolves.toBe(JSON.stringify(body, null, 2))
  })

  it('pretty-prints a BaseVo error body when the client rejects', async () => {
    const body = { isSuccess: false, code: 'NOT_FOUND', message: 'User not found', data: null }
    const error = new axios.AxiosError('Request failed with status code 404')
    error.response = {
      data: body,
      status: 404,
      statusText: 'Not Found',
      headers: {},
      config: { headers: {} } as never
    }
    apiGetMock.mockRejectedValueOnce(error)

    await expect(executePublicGet('http://localhost:8080/api/v1/public/felix/about')).resolves.toBe(JSON.stringify(body, null, 2))
  })

  it('rejects a non-JSON error body that has no BaseVo message', async () => {
    const error = new axios.AxiosError('Request failed with status code 404')
    error.response = {
      data: 'not-json',
      status: 404,
      statusText: 'Not Found',
      headers: {},
      config: { headers: {} } as never
    }
    apiGetMock.mockRejectedValueOnce(error)

    await expect(executePublicGet('http://localhost:8080/api/v1/public/felix/about')).rejects.toThrow(SyntaxError)
  })
})
