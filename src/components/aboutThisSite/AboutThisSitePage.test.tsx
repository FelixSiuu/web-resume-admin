import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AboutThisSitePage from './AboutThisSitePage'

const { pushMock, replaceMock, backMock, postMessageMock, pathnameRef } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  backMock: vi.fn(),
  postMessageMock: vi.fn(),
  pathnameRef: { current: '/en/about-this-site' }
}))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    back: backMock
  })
}))

vi.mock('@/services/message.service', () => ({
  PUBLIC_MESSAGE_USERNAME: 'felix',
  messageService: {
    postMessage: (...args: unknown[]) => postMessageMock(...args)
  }
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector?: (state: { user: { username: string } | null }) => unknown) => {
    const state = { user: null }
    return typeof selector === 'function' ? selector(state) : state
  }
}))

const renderPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  return render(<AboutThisSitePage />, { wrapper })
}

const fillValidForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByPlaceholderText('Your name'), 'Ada')
  await user.type(screen.getByPlaceholderText('you@example.com'), 'ada@example.com')
  await user.type(screen.getByPlaceholderText('At least 10 characters'), 'Hello there, this is a message.')
}

describe('AboutThisSitePage', () => {
  beforeEach(() => {
    pushMock.mockClear()
    replaceMock.mockClear()
    backMock.mockClear()
    postMessageMock.mockReset()
    pathnameRef.current = '/en/about-this-site'
    vi.stubEnv('NEXT_PUBLIC_PUBLIC_SITE_URL', 'https://portfolio.felixsiu.lol')
    window.history.replaceState({ idx: 0 }, '')
  })

  it('shows the English page copy, related links, and disclaimer sections', () => {
    renderPage()

    expect(screen.getByRole('heading', { name: 'About This Site' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Disclaimer' })).toHaveAttribute('href', '#disclaimer')
    expect(screen.getByRole('link', { name: /github\.com\/FelixSiuu\/web-resume-admin$/ })).toHaveAttribute('target', '_blank')
    expect(screen.getByRole('link', { name: /github\.com\/FelixSiuu\/java-resume-backend-public$/ })).toHaveAttribute(
      'href',
      'https://github.com/FelixSiuu/java-resume-backend-public'
    )
    expect(screen.getByRole('link', { name: /https:\/\/portfolio\.felixsiu\.lol/ })).toHaveAttribute('href', 'https://portfolio.felixsiu.lol')
    expect(screen.getByRole('heading', { name: 'Related links' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Message the author' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Disclaimer' })).toBeInTheDocument()
    expect(screen.getByText('We do not sell data.')).toBeInTheDocument()
    expect(screen.getByText('This site does not sell collected data to third parties.')).toBeInTheDocument()
    expect(screen.getByText('Do not submit sensitive data.')).toBeInTheDocument()
    expect(document.getElementById('disclaimer')).not.toBeNull()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })

  it('shows the approved Traditional Chinese copy', () => {
    pathnameRef.current = '/zh-HK/about-this-site'
    renderPage()

    expect(screen.getByRole('button', { name: '← 返回上一頁' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '關於本網站' })).toBeInTheDocument()
    expect(screen.getByText(/本網站是個人學習與展示用的履歷專案。資料如何使用，請見下方/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '免責聲明' })).toHaveAttribute('href', '#disclaimer')
    expect(screen.getByRole('heading', { name: '相關連結' })).toBeInTheDocument()
    expect(screen.getByText('管理後台')).toBeInTheDocument()
    expect(screen.getByText('後端')).toBeInTheDocument()
    expect(screen.getByText('作者的個人網站')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '留言給作者' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('你的姓名')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('留言主題')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('最少10個字')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '送出留言' })).toBeInTheDocument()
    expect(screen.getByText('本網站保存的資料，有些可能被視為敏感資料。')).toBeInTheDocument()
    expect(screen.getByText('不會出售資料。')).toBeInTheDocument()
    expect(screen.getByText('本網站不會將收集的資料出售給第三方。')).toBeInTheDocument()
    expect(screen.getByText('請勿提交敏感資料。')).toBeInTheDocument()
    expect(
      screen.getByText('請不要提交與履歷或留言無關的敏感資料，例如身份證號碼、銀行資料，或其他人的個人資料。')
    ).toBeInTheDocument()
    expect(screen.getByText('帳戶：使用者名稱、加密後的密碼、電郵，以及電郵是否已驗證')).toBeInTheDocument()
    expect(
      screen.getByText(
        '已登入的使用者可以在帳戶頁刪除帳號。刪除後，帳戶會被標為已刪除並結束登入狀態，不是立刻從資料庫永久抹除。留言者沒有帳戶，可以透過本頁的留言表單要求刪除留言。'
      )
    ).toBeInTheDocument()
  })

  it('shows Simplified Chinese copy', () => {
    pathnameRef.current = '/zh-CN/about-this-site'
    renderPage()

    expect(screen.getByRole('heading', { name: '关于本网站' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '免责声明' })).toHaveAttribute('href', '#disclaimer')
    expect(screen.getByRole('button', { name: '送出留言' })).toBeInTheDocument()
    expect(screen.getByText('本网站不会将收集的资料出售给第三方。')).toBeInTheDocument()
  })

  it('keeps the current language prefix on the header link', () => {
    pathnameRef.current = '/zh-HK/about-this-site'
    renderPage()

    expect(screen.getByRole('link', { name: /關於本網站/ })).toHaveAttribute('href', '/zh-HK/about-this-site')
  })

  it('goes to overview in the current language when there is no previous page', async () => {
    pathnameRef.current = '/zh-HK/about-this-site'
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: '← 返回上一頁' }))

    expect(backMock).not.toHaveBeenCalled()
    expect(pushMock).toHaveBeenCalledWith('/zh-HK/overview')
  })

  it('calls router.back when there is a previous page', async () => {
    window.history.replaceState({ idx: 2 }, '')
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: '← Back' }))

    expect(backMock).toHaveBeenCalledTimes(1)
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('replaces history when switching language on this page', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /English/ }))
    await user.click(await screen.findByRole('menuitem', { name: '繁體中文' }))

    expect(replaceMock).toHaveBeenCalledWith('/zh-HK/about-this-site')
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('does not submit when client validation fails', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText('Please input your name!')).toBeInTheDocument()
    expect(screen.getByText('Please input your email!')).toBeInTheDocument()
    expect(screen.getByText('Please input your message!')).toBeInTheDocument()
    expect(postMessageMock).not.toHaveBeenCalled()
  })

  it('posts the public felix message endpoint and shows the backend success message', async () => {
    postMessageMock.mockResolvedValueOnce({
      isSuccess: true,
      code: 'OK',
      message: 'Message sent.',
      data: { cd: 45 }
    })

    const user = userEvent.setup()
    renderPage()
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    await waitFor(() => {
      expect(postMessageMock).toHaveBeenCalledWith({
        name: 'Ada',
        email: 'ada@example.com',
        subject: '',
        message: 'Hello there, this is a message.',
        website: ''
      })
    })
    expect(await screen.findByText('Message sent.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send again in 45s' })).toBeDisabled()
  })

  it('shows a backend validation failure message', async () => {
    postMessageMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'VALIDATION_FAILED',
      message: 'Message must be at least 10 characters.',
      data: null
    })

    const user = userEvent.setup()
    renderPage()
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText('Message must be at least 10 characters.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled()
  })

  it('shows the backend cooldown from data.cd on a rate-limit response', async () => {
    postMessageMock.mockResolvedValueOnce({
      isSuccess: false,
      code: 'RATE_LIMITED',
      message: 'Too many requests, please try again later.',
      data: { cd: 32 }
    })

    const user = userEvent.setup()
    renderPage()
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText('Too many requests, please try again later.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send again in 32s' })).toBeDisabled()
  })
})
