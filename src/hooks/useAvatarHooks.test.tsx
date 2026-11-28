import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import useAvatarHooks from './useAvatarHooks'

const { getAvatarMock, uploadAvatarMock, deleteAvatarMock } = vi.hoisted(() => ({
  getAvatarMock: vi.fn(),
  uploadAvatarMock: vi.fn(),
  deleteAvatarMock: vi.fn()
}))

vi.mock('@/services/myInfo.service', () => ({
  avatarService: {
    getAvatar: getAvatarMock,
    uploadAvatar: uploadAvatarMock,
    deleteAvatar: deleteAvatarMock
  }
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  })

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

const success = (url: string): BaseVo<AvatarVo> => ({
  isSuccess: true,
  code: 'OK',
  message: 'ok',
  data: { url }
})

describe('useAvatarHooks', () => {
  beforeEach(() => {
    getAvatarMock.mockReset()
    uploadAvatarMock.mockReset()
    deleteAvatarMock.mockReset()
  })

  it('uses data.url from BaseVo<AvatarVo> as the image source', async () => {
    getAvatarMock.mockResolvedValue(success('https://oss.example.com/avatars/felix.png'))

    const { result } = renderHook(() => useAvatarHooks(), { wrapper: createWrapper() })

    await waitFor(() => {
      expect(result.current.avatarPreview).toBe('https://oss.example.com/avatars/felix.png')
    })
    expect(getAvatarMock).toHaveBeenCalled()
  })

  it('keeps the empty avatar when url is missing or blank', async () => {
    getAvatarMock.mockResolvedValue(success('   '))

    const blank = renderHook(() => useAvatarHooks(), { wrapper: createWrapper() })

    await waitFor(() => {
      expect(getAvatarMock).toHaveBeenCalled()
    })
    expect(blank.result.current.avatarPreview).toBeNull()
    blank.unmount()

    getAvatarMock.mockClear()
    getAvatarMock.mockResolvedValue({ isSuccess: true, code: 'OK', message: 'ok', data: { url: '' } })

    const empty = renderHook(() => useAvatarHooks(), { wrapper: createWrapper() })

    await waitFor(() => {
      expect(getAvatarMock).toHaveBeenCalled()
    })
    expect(empty.result.current.avatarPreview).toBeNull()
  })

  it('keeps the empty avatar when GET returns a failure BaseVo', async () => {
    getAvatarMock.mockResolvedValue({
      isSuccess: false,
      code: 'NOT_FOUND',
      message: 'Avatar not found',
      data: null
    })

    const { result } = renderHook(() => useAvatarHooks(), { wrapper: createWrapper() })

    await waitFor(() => {
      expect(getAvatarMock).toHaveBeenCalled()
    })
    expect(result.current.avatarPreview).toBeNull()
  })

  it('keeps the empty avatar when GET rejects', async () => {
    getAvatarMock.mockRejectedValue(new Error('unauthorized'))

    const { result } = renderHook(() => useAvatarHooks(), { wrapper: createWrapper() })

    await waitFor(() => {
      expect(getAvatarMock).toHaveBeenCalled()
    })
    expect(result.current.avatarPreview).toBeNull()
  })

  it('still uploads and deletes through the existing avatar service and surfaces BaseVo.message', async () => {
    getAvatarMock.mockResolvedValue(success('https://oss.example.com/avatars/felix.png'))
    uploadAvatarMock.mockResolvedValueOnce({ isSuccess: true, code: 'OK', message: 'uploaded', data: null })
    deleteAvatarMock.mockResolvedValueOnce({ isSuccess: false, code: 'FAIL', message: 'delete failed', data: null })

    const { result } = renderHook(() => useAvatarHooks(), { wrapper: createWrapper() })
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })

    await waitFor(() => {
      expect(result.current.avatarPreview).toBe('https://oss.example.com/avatars/felix.png')
    })

    const getsBeforeUpload = getAvatarMock.mock.calls.length
    await expect(result.current.uploadAvatar(file)).resolves.toBeUndefined()
    expect(uploadAvatarMock).toHaveBeenCalledWith(file)
    await waitFor(() => {
      expect(getAvatarMock.mock.calls.length).toBeGreaterThan(getsBeforeUpload)
    })

    await expect(result.current.removeAvatar()).rejects.toThrow('delete failed')
    expect(deleteAvatarMock).toHaveBeenCalledWith()
  })
})
