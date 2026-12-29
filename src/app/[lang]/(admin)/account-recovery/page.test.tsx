import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { messagesFor } from '@/i18n/messages'
import { utils } from '@/utils'
import AccountRecoveryPage from './page'

const render = (ui: ReactElement) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
  })
  return rtlRender(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

const queryAccount = {
  username: 'felix',
  deletedAt: '2026-12-23T08:00:00Z',
  permanentlyDeleteTime: '2027-01-22T08:00:00Z',
  expiresInSeconds: 30
}

const {
  sendQueryTokenMock,
  queryDeletedAccountMock,
  restoreAccountMock,
  sendPermanentDeleteTokenMock,
  permanentlyDeleteAccountMock,
  pendingState
} = vi.hoisted(() => ({
  sendQueryTokenMock: vi.fn(),
  queryDeletedAccountMock: vi.fn(),
  restoreAccountMock: vi.fn(),
  sendPermanentDeleteTokenMock: vi.fn(),
  permanentlyDeleteAccountMock: vi.fn(),
  pendingState: {
    isPendingSendQueryToken: false,
    isPendingQueryDeletedAccount: false,
    isPendingRestoreAccount: false,
    isPendingSendPermanentDeleteToken: false,
    isPendingPermanentDeleteAccount: false
  }
}))

vi.mock('@/hooks/useRecoveryHooks', () => ({
  useSendQueryTokenMutation: () => ({
    sendQueryToken: sendQueryTokenMock,
    isPendingSendQueryToken: pendingState.isPendingSendQueryToken
  }),
  useQueryDeletedAccountMutation: () => ({
    queryDeletedAccount: queryDeletedAccountMock,
    isPendingQueryDeletedAccount: pendingState.isPendingQueryDeletedAccount
  }),
  useRestoreAccountMutation: () => ({
    restoreAccount: restoreAccountMock,
    isPendingRestoreAccount: pendingState.isPendingRestoreAccount
  }),
  useSendPermanentDeleteTokenMutation: () => ({
    sendPermanentDeleteToken: sendPermanentDeleteTokenMock,
    isPendingSendPermanentDeleteToken: pendingState.isPendingSendPermanentDeleteToken
  }),
  usePermanentDeleteAccountMutation: () => ({
    permanentlyDeleteAccount: permanentlyDeleteAccountMock,
    isPendingPermanentDeleteAccount: pendingState.isPendingPermanentDeleteAccount
  })
}))

const fill = (placeholder: string, value: string) => {
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } })
}

const sendQueryCode = (username = 'felix') => {
  fill('Username', username)
  fireEvent.click(screen.getByRole('button', { name: /send query code/i }))
}

const queryDeletedAccount = (code = 'AbC123') => {
  fill('Query code', code)
  fireEvent.click(screen.getByRole('button', { name: /query deleted account/i }))
}

const cooldownSeconds = (label: string | null) => {
  const match = label?.match(/(\d+)/)
  return match ? Number(match[1]) : NaN
}

const expectQueryLookupVisible = () => {
  expect(screen.getByPlaceholderText('Username')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /send query code/i })).toBeInTheDocument()
  expect(screen.getByPlaceholderText('Query code')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /query deleted account/i })).toBeInTheDocument()
}

const expectQueryLookupHidden = () => {
  expect(screen.queryByPlaceholderText('Username')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /send query code/i })).not.toBeInTheDocument()
  expect(screen.queryByPlaceholderText('Query code')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /query deleted account/i })).not.toBeInTheDocument()
}

const expectCooldownAtMost = async (maxSeconds: number) => {
  const button = await screen.findByRole('button', { name: /^Resend in \d+s$/ })
  expect(button).toBeDisabled()
  const seconds = cooldownSeconds(button.textContent)
  expect(seconds).toBeGreaterThan(0)
  expect(seconds).toBeLessThanOrEqual(maxSeconds)
  return button
}

describe('Account recovery page', () => {
  beforeEach(() => {
    sendQueryTokenMock.mockReset()
    queryDeletedAccountMock.mockReset()
    restoreAccountMock.mockReset()
    sendPermanentDeleteTokenMock.mockReset()
    permanentlyDeleteAccountMock.mockReset()
    pendingState.isPendingSendQueryToken = false
    pendingState.isPendingQueryDeletedAccount = false
    pendingState.isPendingRestoreAccount = false
    pendingState.isPendingSendPermanentDeleteToken = false
    pendingState.isPendingPermanentDeleteAccount = false
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.clearAllTimers()
  })

  it('uses the specified page name in all three languages', () => {
    expect(messagesFor('en').recovery.title).toBe('Account Recovery and Deletion')
    expect(messagesFor('zh-HK').recovery.title).toBe('帳戶恢復與刪除')
    expect(messagesFor('zh-CN').recovery.title).toBe('账户恢复与删除')
    expect(messagesFor('zh-HK').recovery.restored).toBe('帳戶已恢復。')
    expect(messagesFor('zh-HK').recovery.goToLogin).toBe('前往登入')
    expect(messagesFor('zh-CN').recovery.restored).toBe('账户已恢复。')
    expect(messagesFor('zh-CN').recovery.goToLogin).toBe('前往登录')
    expect(messagesFor('en').recovery.restored).toBe('Your account has been restored.')
    expect(messagesFor('en').recovery.goToLogin).toBe('Go to login')
    expect(messagesFor('zh-HK').recovery.permanentlyDeleted).toBe('帳戶徹底刪除成功')
    expect(messagesFor('zh-CN').recovery.permanentlyDeleted).toBe('账户彻底删除成功')
    expect(messagesFor('en').recovery.permanentlyDeleted).toBe('Account permanently deleted.')
  })

  it('sends a query code and shows the backend message', async () => {
    sendQueryTokenMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'We sent a query code to your email.',
      data: { cd: 0 }
    })

    render(<AccountRecoveryPage />)

    expect(screen.getByRole('heading', { name: 'Account Recovery and Deletion' })).toBeInTheDocument()
    sendQueryCode('  felix  ')

    await waitFor(() => {
      expect(sendQueryTokenMock).toHaveBeenCalledWith({ username: 'felix' })
    })
    expect(await screen.findByText('We sent a query code to your email.')).toBeInTheDocument()
  })

  it('shows the cooldown from a successful query-code response', async () => {
    sendQueryTokenMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'We sent a query code to your email.',
      data: { cd: 3 }
    })

    render(<AccountRecoveryPage />)
    sendQueryCode()

    await expectCooldownAtMost(3)
  })

  it('shows RATE_LIMITED remaining seconds from data.cd', async () => {
    sendQueryTokenMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'RATE_LIMITED',
      message: 'Please wait before requesting another code.',
      data: { cd: 3 }
    })

    render(<AccountRecoveryPage />)
    sendQueryCode()

    expect(await screen.findByText('Please wait before requesting another code.')).toBeInTheDocument()
    await expectCooldownAtMost(3)
  })

  it('does not start a cooldown when a failed send returns data null', async () => {
    sendQueryTokenMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'NOT_FOUND',
      message: 'No deleted account matches that username.',
      data: null
    })

    render(<AccountRecoveryPage />)
    sendQueryCode()

    expect(await screen.findByText('No deleted account matches that username.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /send query code/i })).toBeEnabled()
    expect(screen.queryByRole('button', { name: /resend in/i })).not.toBeInTheDocument()
  })

  it('queries the deleted account and shows local deletion time, deadline, and validity', async () => {
    queryDeletedAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'Deleted account found.',
      data: queryAccount
    })

    render(<AccountRecoveryPage />)
    queryDeletedAccount('  AbC123  ')

    await waitFor(() => {
      expect(queryDeletedAccountMock).toHaveBeenCalledWith({ code: 'AbC123' })
    })

    expect(await screen.findByText('felix')).toBeInTheDocument()
    expect(screen.getByText('Deletion time:')).toBeInTheDocument()
    expect(screen.getByText(utils.formatDateString(queryAccount.deletedAt))).toBeInTheDocument()
    expect(screen.getByText('Deadline to restore or permanently delete:')).toBeInTheDocument()
    expect(screen.getByText(utils.formatDateString(queryAccount.permanentlyDeleteTime))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Restore account' })).toBeEnabled()
    expect(screen.queryByPlaceholderText('Permanent-delete code')).not.toBeInTheDocument()
    expectQueryLookupHidden()
  })

  it('restores the account with the query code and stays on the page with a login link', async () => {
    queryDeletedAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'Deleted account found.',
      data: queryAccount
    })
    restoreAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'backend restore message',
      data: null
    })

    render(<AccountRecoveryPage />)
    queryDeletedAccount()
    expect(await screen.findByRole('button', { name: 'Restore account' })).toBeEnabled()
    expectQueryLookupHidden()
    fireEvent.click(screen.getByRole('button', { name: 'Restore account' }))

    await waitFor(() => {
      expect(restoreAccountMock).toHaveBeenCalledWith({ code: 'AbC123' })
    })

    expect(await screen.findByText('Your account has been restored.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to login' })).toHaveAttribute('href', '/en/login')
    expect(screen.queryByText('backend restore message')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Restore account' })).not.toBeInTheDocument()
  })

  it('sends a permanent-delete code, then permanently deletes with both codes', async () => {
    queryDeletedAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'Deleted account found.',
      data: queryAccount
    })
    sendPermanentDeleteTokenMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'We sent a permanent-delete code to your email.',
      data: { cd: 0 }
    })
    permanentlyDeleteAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'backend delete message',
      data: null
    })

    render(<AccountRecoveryPage />)
    queryDeletedAccount()
    expect(await screen.findByRole('button', { name: 'Send permanent-delete code' })).toBeEnabled()
    expectQueryLookupHidden()
    fireEvent.click(screen.getByRole('button', { name: 'Send permanent-delete code' }))

    await waitFor(() => {
      expect(sendPermanentDeleteTokenMock).toHaveBeenCalledWith({ code: 'AbC123' })
    })
    expect(await screen.findByText('We sent a permanent-delete code to your email.')).toBeInTheDocument()

    fill('Permanent-delete code', '  XyZ789  ')
    fireEvent.click(screen.getByRole('button', { name: 'Permanently delete' }))

    await waitFor(() => {
      expect(permanentlyDeleteAccountMock).toHaveBeenCalledWith({
        code: 'AbC123',
        permanentDeleteCode: 'XyZ789'
      })
    })

    expect(await screen.findByText('Account permanently deleted.')).toBeInTheDocument()
    expect(screen.queryByText('backend delete message')).not.toBeInTheDocument()
  })

  it('shows the permanent-delete cooldown from RATE_LIMITED data.cd', async () => {
    queryDeletedAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'Deleted account found.',
      data: queryAccount
    })
    sendPermanentDeleteTokenMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'RATE_LIMITED',
      message: 'Please wait before requesting another code.',
      data: { cd: 3 }
    })

    render(<AccountRecoveryPage />)
    queryDeletedAccount()
    fireEvent.click(await screen.findByRole('button', { name: 'Send permanent-delete code' }))

    expect(await screen.findByText('Please wait before requesting another code.')).toBeInTheDocument()
    await expectCooldownAtMost(3)
    expect(screen.getByPlaceholderText('Permanent-delete code')).toBeInTheDocument()
  })

  it('counts down page validity and stops operations after expiry', async () => {
    queryDeletedAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'Deleted account found.',
      data: { ...queryAccount, expiresInSeconds: 2 }
    })

    render(<AccountRecoveryPage />)
    queryDeletedAccount()

    expect(await screen.findByRole('button', { name: 'Restore account' })).toBeEnabled()
    expect(
      await screen.findByText(
        'This page has expired. Query the deleted account again to restore or permanently delete it.',
        {},
        { timeout: 4000 }
      )
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Restore account' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Send permanent-delete code' })).toBeDisabled()
    expect(restoreAccountMock).not.toHaveBeenCalled()
    expectQueryLookupVisible()
  })

  it('hides query lookup after a successful query and shows it again after expiry', async () => {
    sendQueryTokenMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'We sent a query code to your email.',
      data: { cd: 0 }
    })
    queryDeletedAccountMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'Deleted account found.',
      data: { ...queryAccount, expiresInSeconds: 2 }
    })

    vi.useFakeTimers()
    render(<AccountRecoveryPage />)
    sendQueryCode()

    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.getByText('We sent a query code to your email.')).toBeInTheDocument()

    queryDeletedAccount()
    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.getByRole('button', { name: 'Restore account' })).toBeEnabled()
    expectQueryLookupHidden()
    expect(screen.queryByText('We sent a query code to your email.')).not.toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })

    expectQueryLookupVisible()
    expect(screen.getByText('We sent a query code to your email.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Restore account' })).toBeDisabled()
  })
})
