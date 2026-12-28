import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  usePermanentDeleteAccountMutation,
  useQueryDeletedAccountMutation,
  useRestoreAccountMutation,
  useSendPermanentDeleteTokenMutation,
  useSendQueryTokenMutation
} from './useRecoveryHooks'

const {
  sendQueryTokenMock,
  queryDeletedAccountMock,
  restoreMock,
  sendPermanentDeleteTokenMock,
  permanentlyDeleteMock
} = vi.hoisted(() => ({
  sendQueryTokenMock: vi.fn(),
  queryDeletedAccountMock: vi.fn(),
  restoreMock: vi.fn(),
  sendPermanentDeleteTokenMock: vi.fn(),
  permanentlyDeleteMock: vi.fn()
}))

vi.mock('@/services/recovery.service', () => ({
  recoveryService: {
    sendQueryToken: sendQueryTokenMock,
    queryDeletedAccount: queryDeletedAccountMock,
    restore: restoreMock,
    sendPermanentDeleteToken: sendPermanentDeleteTokenMock,
    permanentlyDelete: permanentlyDeleteMock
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

describe('account recovery hooks', () => {
  beforeEach(() => {
    sendQueryTokenMock.mockReset()
    queryDeletedAccountMock.mockReset()
    restoreMock.mockReset()
    sendPermanentDeleteTokenMock.mockReset()
    permanentlyDeleteMock.mockReset()
  })

  it('returns the query-token BaseVo including data.cd', async () => {
    const body = {
      isSuccess: true as const,
      code: 'OK' as const,
      message: 'sent',
      data: { cd: 60 }
    }
    sendQueryTokenMock.mockResolvedValueOnce(body)

    const { result } = renderHook(() => useSendQueryTokenMutation(), { wrapper: createWrapper() })

    await expect(result.current.sendQueryToken({ username: 'felix' })).resolves.toEqual(body)
  })

  it('returns a RATE_LIMITED BaseVo including remaining seconds', async () => {
    const body = {
      isSuccess: false as const,
      code: 'RATE_LIMITED',
      message: 'Please wait',
      data: { cd: 12 }
    }
    sendPermanentDeleteTokenMock.mockResolvedValueOnce(body)

    const { result } = renderHook(() => useSendPermanentDeleteTokenMutation(), { wrapper: createWrapper() })

    await expect(result.current.sendPermanentDeleteToken({ code: 'AbC123' })).resolves.toEqual(body)
  })

  it('returns the queried deleted-account payload', async () => {
    const body = {
      isSuccess: true as const,
      code: 'OK' as const,
      message: 'found',
      data: {
        username: 'felix',
        deletedAt: '2026-12-23T08:00:00Z',
        permanentlyDeleteTime: '2027-01-22T08:00:00Z',
        expiresInSeconds: 840
      }
    }
    queryDeletedAccountMock.mockResolvedValueOnce(body)

    const { result } = renderHook(() => useQueryDeletedAccountMutation(), { wrapper: createWrapper() })

    await expect(result.current.queryDeletedAccount({ code: 'AbC123' })).resolves.toEqual(body)
  })

  it('returns restore and permanent-delete BaseVo bodies', async () => {
    const restoreBody = { isSuccess: true as const, code: 'OK' as const, message: 'restored', data: null }
    const deleteBody = { isSuccess: true as const, code: 'OK' as const, message: 'deleted', data: null }
    restoreMock.mockResolvedValueOnce(restoreBody)
    permanentlyDeleteMock.mockResolvedValueOnce(deleteBody)

    const restoreHook = renderHook(() => useRestoreAccountMutation(), { wrapper: createWrapper() })
    const deleteHook = renderHook(() => usePermanentDeleteAccountMutation(), { wrapper: createWrapper() })

    await expect(restoreHook.result.current.restoreAccount({ code: 'AbC123' })).resolves.toEqual(restoreBody)
    await expect(
      deleteHook.result.current.permanentlyDeleteAccount({ code: 'AbC123', permanentDeleteCode: 'XyZ789' })
    ).resolves.toEqual(deleteBody)
  })
})
