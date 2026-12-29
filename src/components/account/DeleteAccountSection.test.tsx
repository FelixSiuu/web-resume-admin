import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { messagesFor } from '@/i18n/messages'
import DeleteAccountSection from './DeleteAccountSection'

const confirmPoints = {
  en: [
    'After deletion, the system will permanently delete this account on schedule after 30 days. Until then, the data remains stored in the database.',
    'You can restore the account within those 30 days. Deletion signs you out, and you cannot sign in during that period. Use the Account Recovery and Deletion entry on the login page to restore it.',
    'After 30 days and the scheduled deletion, the account can no longer be restored.',
    'To permanently delete the account early, go to the Account Recovery and Deletion page, complete email verification, and then permanently delete it.',
    "For 30 days after deletion, others will not be able to obtain this account's public resume data. After the account is restored, this data will be provided again."
  ],
  'zh-HK': [
    '刪除後，系統會在 30 天後排程徹底刪除這個帳戶。在此期間，資料仍儲存在資料庫。',
    '這 30 天內可以恢復帳戶。刪除後會登出，期間也不能登入。請到登入頁，透過「帳戶恢復與刪除」入口恢復。',
    '滿 30 天並完成排程刪除後，帳戶將不能再恢復。',
    '如需提前徹底刪除，請到「帳戶恢復與刪除」頁，先完成郵箱驗證，再徹底刪除帳戶。',
    '刪除後的 30 天內，其他人將無法取得這個帳戶公開的履歷資料。恢復帳戶後，這些資料會重新提供。'
  ],
  'zh-CN': [
    '删除后，系统会在 30 天后排程彻底删除这个账户。在此期间，数据仍存储在数据库。',
    '这 30 天内可以恢复账户。删除后会登出，期间也不能登录。请到登录页，通过「账户恢复与删除」入口恢复。',
    '满 30 天并完成排程删除后，账户将不能再恢复。',
    '如需提前彻底删除，请到「账户恢复与删除」页，先完成邮箱验证，再彻底删除账户。',
    '删除后的 30 天内，其他人将无法取得这个账户公开的履历资料。恢复账户后，这些资料会重新提供。'
  ]
} as const

beforeAll(() => {
  const original = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudoElt?: string | null) => {
    if (pseudoElt) {
      return { getPropertyValue: () => '' } as unknown as CSSStyleDeclaration
    }
    return original(element)
  })
})

const successBody = (message: string, cd: number, email?: string | null) => ({
  isSuccess: true as const,
  code: 'OK' as const,
  message,
  data: email === undefined ? { cd } : { cd, email }
})

const { requestDeleteTokenMock, deleteAccountMock, pendingState } = vi.hoisted(() => ({
  requestDeleteTokenMock: vi.fn(),
  deleteAccountMock: vi.fn(),
  pendingState: { isPendingRequestDeleteToken: false, isPendingDeleteAccount: false }
}))

vi.mock('@/hooks/useAccountHooks', () => ({
  useRequestDeleteTokenMutation: () => ({
    requestDeleteToken: requestDeleteTokenMock,
    isPendingRequestDeleteToken: pendingState.isPendingRequestDeleteToken
  }),
  useDeleteAccountMutation: () => ({
    deleteAccount: deleteAccountMock,
    isPendingDeleteAccount: pendingState.isPendingDeleteAccount
  })
}))

const setupUser = () => userEvent.setup({ delay: null })

const openDialog = async (user: ReturnType<typeof setupUser>) => {
  await user.click(screen.getByRole('button', { name: 'Delete Account' }))
  expect(await screen.findByRole('dialog')).toBeInTheDocument()
}

const sendCode = async (user: ReturnType<typeof setupUser>) => {
  await user.click(screen.getByRole('button', { name: 'Send verification code' }))
}

describe('DeleteAccountSection', () => {
  beforeEach(() => {
    requestDeleteTokenMock.mockReset()
    deleteAccountMock.mockReset()
    pendingState.isPendingRequestDeleteToken = false
    pendingState.isPendingDeleteAccount = false
  })

  it('uses the specified restore-window copy in all three languages', () => {
    expect(messagesFor('en').deleteAccount.confirmScheduledDelete).toBe(confirmPoints.en[0])
    expect(messagesFor('en').deleteAccount.confirmRestoreWindow).toBe(confirmPoints.en[1])
    expect(messagesFor('en').deleteAccount.confirmNoRestoreAfter).toBe(confirmPoints.en[2])
    expect(messagesFor('en').deleteAccount.confirmPermanentDeleteEarly).toBe(confirmPoints.en[3])
    expect(messagesFor('en').deleteAccount.confirmPublicResumeHidden).toBe(confirmPoints.en[4])
    expect(messagesFor('zh-HK').deleteAccount.confirmScheduledDelete).toBe(confirmPoints['zh-HK'][0])
    expect(messagesFor('zh-HK').deleteAccount.confirmRestoreWindow).toBe(confirmPoints['zh-HK'][1])
    expect(messagesFor('zh-HK').deleteAccount.confirmNoRestoreAfter).toBe(confirmPoints['zh-HK'][2])
    expect(messagesFor('zh-HK').deleteAccount.confirmPermanentDeleteEarly).toBe(confirmPoints['zh-HK'][3])
    expect(messagesFor('zh-HK').deleteAccount.confirmPublicResumeHidden).toBe(confirmPoints['zh-HK'][4])
    expect(messagesFor('zh-CN').deleteAccount.confirmScheduledDelete).toBe(confirmPoints['zh-CN'][0])
    expect(messagesFor('zh-CN').deleteAccount.confirmRestoreWindow).toBe(confirmPoints['zh-CN'][1])
    expect(messagesFor('zh-CN').deleteAccount.confirmNoRestoreAfter).toBe(confirmPoints['zh-CN'][2])
    expect(messagesFor('zh-CN').deleteAccount.confirmPermanentDeleteEarly).toBe(confirmPoints['zh-CN'][3])
    expect(messagesFor('zh-CN').deleteAccount.confirmPublicResumeHidden).toBe(confirmPoints['zh-CN'][4])
    expect(messagesFor('en').deleteAccount.summary).toBe(
      'Delete your account and sign out. You can restore it within 30 days.'
    )
    expect(messagesFor('zh-HK').deleteAccount.summary).toBe('刪除你的帳戶並登出。刪除後 30 天內可以恢復。')
    expect(messagesFor('zh-CN').deleteAccount.summary).toBe('删除你的账户并退出登录。删除后 30 天内可以恢复。')
    expect(messagesFor('en').deleteAccount.cannotUndo).toBe('You can restore the account within 30 days.')
    expect(messagesFor('zh-HK').deleteAccount.cannotUndo).toBe('刪除後 30 天內可以恢復。')
    expect(messagesFor('zh-CN').deleteAccount.cannotUndo).toBe('删除后 30 天内可以恢复。')
    expect(messagesFor('en').deleteAccount.confirmDelete).toBe('Confirm deletion')
    expect(messagesFor('zh-HK').deleteAccount.confirmDelete).toBe('確認刪除')
    expect(messagesFor('zh-CN').deleteAccount.confirmDelete).toBe('确认删除')
    expect(messagesFor('en').recovery.permanentlyDelete).toBe('Permanently delete')
    expect(messagesFor('zh-HK').recovery.permanentlyDelete).toBe('徹底刪除')
    expect(messagesFor('zh-CN').recovery.permanentlyDelete).toBe('彻底删除')
  })

  it('opens a warning step and does not delete until a code is confirmed', async () => {
    const user = setupUser()
    render(<DeleteAccountSection />)

    expect(screen.getByText('Delete your account and sign out. You can restore it within 30 days.')).toBeInTheDocument()
    await openDialog(user)

    for (const point of confirmPoints.en) {
      expect(screen.getByText(point)).toBeInTheDocument()
    }
    expect(screen.queryByText('This action cannot be undone. You will need to register again to use this admin system.')).not.toBeInTheDocument()
    expect(screen.getByText('Clicking Send verification code will send a verification code to your email.')).toBeInTheDocument()
    const sendButton = screen.getByRole('button', { name: 'Send verification code' })
    expect(sendButton).toHaveClass('ant-btn-primary')
    expect(sendButton).not.toHaveClass('ant-btn-dangerous')
    expect(screen.queryByRole('button', { name: 'Confirm deletion' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog').textContent).not.toMatch(/@/)
    expect(deleteAccountMock).not.toHaveBeenCalled()
    expect(requestDeleteTokenMock).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(requestDeleteTokenMock).not.toHaveBeenCalled()
    expect(deleteAccountMock).not.toHaveBeenCalled()
  })

  it('stays in the dialog after a successful send and deletes with the entered code', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce(
      successBody("We've sent a verification code to your email. Please check your inbox.", 0)
    )
    deleteAccountMock.mockResolvedValueOnce(undefined)

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    expect(requestDeleteTokenMock).toHaveBeenCalledTimes(1)
    expect(await screen.findByText("We've sent a verification code to your email. Please check your inbox.")).toBeInTheDocument()
    expect(screen.getByText('You can restore the account within 30 days.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resend' })).toHaveClass('ant-btn-link')
    expect(screen.getByRole('button', { name: 'Resend' })).not.toHaveClass('ant-btn-dangerous')

    const deleteButton = screen.getByRole('button', { name: 'Confirm deletion' })
    expect(deleteButton).toBeDisabled()
    expect(deleteButton).toHaveClass('ant-btn-dangerous')
    expect(deleteButton).not.toHaveClass('ant-btn-primary')

    const input = screen.getByRole('textbox', { name: 'Verification code' })
    await waitFor(() => expect(input).toHaveFocus())
    await user.type(input, 'AbC123')
    expect(deleteButton).toBeEnabled()
    await user.click(deleteButton)

    await waitFor(() => expect(deleteAccountMock).toHaveBeenCalledWith({ code: 'AbC123' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('appends a backend masked email in bold after a successful send', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce(
      successBody("We've sent a verification code to your email. Please check your inbox.", 0, 'f****@gmail.com')
    )

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    const email = await screen.findByText('f****@gmail.com')
    expect(email.tagName).toBe('STRONG')
    expect(email.className).toBe('')
    expect(email).not.toHaveAttribute('style')
    expect(email.closest('.ant-typography')).not.toHaveClass('ant-typography-danger')
    expect(email.parentElement).toHaveTextContent(
      "We've sent a verification code to your email. Please check your inbox. f****@gmail.com"
    )
  })

  it('does not append a mask when email is null, blank, or missing', async () => {
    requestDeleteTokenMock
      .mockResolvedValueOnce(successBody('Delete code sent.', 0, null))
      .mockResolvedValueOnce(successBody('Delete code sent.', 0, '   '))
      .mockResolvedValueOnce(successBody('Delete code sent.', 0))

    const user = setupUser()
    render(<DeleteAccountSection />)

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await openDialog(user)
      await sendCode(user)
      expect(await screen.findByText('Delete code sent.')).toBeInTheDocument()
      expect(screen.queryByText(/@/)).not.toBeInTheDocument()
      expect(document.querySelector('strong')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
  })

  it('clears a previous mask when a later send fails with a null email', async () => {
    requestDeleteTokenMock
      .mockResolvedValueOnce(successBody('Delete code sent.', 0, 'f****@gmail.com'))
      .mockResolvedValueOnce({
        isSuccess: false,
        code: 'RATE_LIMIT',
        message: 'Please wait before requesting another code.',
        data: { cd: 8, email: null }
      })

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    expect(await screen.findByText('f****@gmail.com')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Resend' }))

    expect(await screen.findByText('Please wait before requesting another code.')).toBeInTheDocument()
    expect(screen.queryByText('f****@gmail.com')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resend in 8s' })).toBeDisabled()
  })

  it('shows the API message for a different success body instead of a hardcoded sentence', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce(successBody('Delete code sent.', 0))

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    expect(await screen.findByText('Delete code sent.')).toBeInTheDocument()
    expect(screen.queryByText("We've sent a verification code to your email. Please check your inbox.")).not.toBeInTheDocument()
  })

  it('disables resend until the backend cooldown ends', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce(successBody('Delete code sent.', 1))

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    expect(await screen.findByRole('button', { name: 'Resend in 1s' })).toBeDisabled()
    const resend = await screen.findByRole('button', { name: 'Resend' }, { timeout: 2000 })
    expect(resend).toBeEnabled()
  })

  it('stays on the warning step when the email is not verified', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'EMAIL_UNVERIFIED',
      message: 'Please verify your email before deleting your account.',
      data: null
    })

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    expect(await screen.findByText('Please verify your email before deleting your account.')).toBeInTheDocument()
    expect(screen.getByText('Verify your email first in the Email section on this page.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send verification code' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Verification code' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirm deletion' })).not.toBeInTheDocument()
    expect(screen.queryByText(/@/)).not.toBeInTheDocument()
    expect(deleteAccountMock).not.toHaveBeenCalled()
  })

  it('starts the countdown from a failed send when cooldown data is present', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'RATE_LIMIT',
      message: 'Please wait before requesting another code.',
      data: { cd: 12, email: null }
    })

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    expect(await screen.findByText('Please wait before requesting another code.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resend in 12s' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Verification code' })).toBeInTheDocument()
    expect(screen.queryByText('Verify your email first in the Email section on this page.')).not.toBeInTheDocument()
    expect(screen.queryByText(/@/)).not.toBeInTheDocument()
  })

  it('keeps the dialog open and shows a wrong code on the input', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce(successBody('Delete code sent.', 25))
    deleteAccountMock.mockRejectedValueOnce(new Error('Verification code is incorrect'))

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    const input = await screen.findByRole('textbox', { name: 'Verification code' })
    await user.type(input, 'AbC123')
    await user.click(screen.getByRole('button', { name: 'Confirm deletion' }))

    expect(await screen.findByText('Verification code is incorrect')).toBeInTheDocument()
    expect(input).toHaveValue('AbC123')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resend in 25s' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Send verification code' })).not.toBeInTheDocument()
    expect(deleteAccountMock).toHaveBeenCalledTimes(1)
  })

  it('does not submit a code that is not 6 letters or numbers', async () => {
    requestDeleteTokenMock.mockResolvedValueOnce(successBody('Delete code sent.', 0))

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    const input = await screen.findByRole('textbox', { name: 'Verification code' })
    await user.type(input, '12ab!@')
    await user.click(screen.getByRole('button', { name: 'Confirm deletion' }))

    expect(await screen.findByText('Enter a 6-character code using letters and numbers.')).toBeInTheDocument()
    expect(deleteAccountMock).not.toHaveBeenCalled()
  })

  it('does not delete when the dialog is cancelled, and the next send uses the new cooldown', async () => {
    requestDeleteTokenMock
      .mockResolvedValueOnce(successBody('Delete code sent.', 40))
      .mockResolvedValueOnce(successBody('Delete code sent again.', 7))

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)
    expect(await screen.findByRole('button', { name: 'Resend in 40s' })).toBeDisabled()

    await user.type(screen.getByRole('textbox', { name: 'Verification code' }), 'AbC123')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(deleteAccountMock).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await openDialog(user)
    expect(screen.getByRole('button', { name: 'Send verification code' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /resend in/i })).not.toBeInTheDocument()

    await sendCode(user)
    expect(await screen.findByText('Delete code sent again.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resend in 7s' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Resend in 40s' })).not.toBeInTheDocument()
  })

  it('applies a new resend cooldown from the backend and stays on the code step if that send fails', async () => {
    requestDeleteTokenMock
      .mockResolvedValueOnce(successBody('Delete code sent.', 0))
      .mockResolvedValueOnce({
        isSuccess: false,
        code: 'RATE_LIMIT',
        message: 'Please wait before requesting another code.',
        data: { cd: 8 }
      })

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await sendCode(user)

    const input = await screen.findByRole('textbox', { name: 'Verification code' })
    await user.type(input, 'AbC123')
    await user.click(screen.getByRole('button', { name: 'Resend' }))

    expect(await screen.findByText('Please wait before requesting another code.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resend in 8s' })).toBeDisabled()
    expect(input).toHaveValue('AbC123')
    expect(screen.queryByText('Verify your email first in the Email section on this page.')).not.toBeInTheDocument()
    expect(requestDeleteTokenMock).toHaveBeenCalledTimes(2)
    expect(deleteAccountMock).not.toHaveBeenCalled()
  })

  it('ignores a second send while the first request is still in flight', async () => {
    let resolveRequest: (value: ReturnType<typeof successBody>) => void = () => undefined
    requestDeleteTokenMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve
        })
    )

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)

    const sendButton = screen.getByRole('button', { name: 'Send verification code' })
    await user.click(sendButton)
    await user.click(sendButton)

    expect(requestDeleteTokenMock).toHaveBeenCalledTimes(1)
    resolveRequest(successBody('Delete code sent.', 0))
    expect(await screen.findByText('Delete code sent.')).toBeInTheDocument()
  })

  it('disables the send button while a token request is pending', async () => {
    pendingState.isPendingRequestDeleteToken = true

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)

    expect(screen.getByRole('button', { name: /send verification code/i })).toBeDisabled()
  })

  it('drops a token response that arrives after the dialog is closed', async () => {
    let resolveRequest: (value: ReturnType<typeof successBody>) => void = () => undefined
    requestDeleteTokenMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve
        })
    )

    const user = setupUser()
    render(<DeleteAccountSection />)
    await openDialog(user)
    await user.click(screen.getByRole('button', { name: 'Send verification code' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    resolveRequest(successBody('Delete code sent.', 15))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await openDialog(user)

    expect(screen.getByRole('button', { name: 'Send verification code' })).toBeInTheDocument()
    expect(screen.queryByText('Delete code sent.')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Resend in 15s' })).not.toBeInTheDocument()
    expect(deleteAccountMock).not.toHaveBeenCalled()
  })
})
