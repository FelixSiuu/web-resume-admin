import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import ProjectCover from './ProjectCover'
import { COVER_SELECTED_TOO_LARGE_ERROR, MAX_COVER_UPLOAD_BYTES } from '@/utils/projectCover'

const pathnameRef = vi.hoisted(() => ({ current: '/en/overview/projects/new' }))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn()
  })
}))

beforeAll(() => {
  const original = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudoElt?: string | null) => {
    if (pseudoElt) {
      return { getPropertyValue: () => '' } as unknown as CSSStyleDeclaration
    }
    return original(element)
  })
})

describe('ProjectCover', () => {
  beforeEach(() => {
    pathnameRef.current = '/en/overview/projects/new'
  })

  it('shows a placeholder, an optional caption, and no hero checkbox', async () => {
    const user = userEvent.setup()
    render(<ProjectCover />)

    expect(screen.getByText('No cover image')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upload cover' })).toBeInTheDocument()
    expect(screen.getByLabelText('Caption')).toBeInTheDocument()
    expect(screen.getByLabelText('Caption (繁體中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('Caption (简体中文)')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Optional. Used as the image alt text.')).not.toBeRequired()
    expect(screen.getAllByPlaceholderText('Optional.')).toHaveLength(2)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByText(/is cover/i)).not.toBeInTheDocument()
    expect(screen.getByText(/The file you select must be 5MB or smaller/i)).toBeInTheDocument()
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Caption'), 'Desk shot')
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()
  })

  it('keeps caption titles fixed when the UI language is Traditional Chinese', () => {
    pathnameRef.current = '/zh-HK/overview/projects/new'
    render(<ProjectCover />)

    expect(screen.getByLabelText('Caption')).toBeInTheDocument()
    expect(screen.getByLabelText('Caption (繁體中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('Caption (简体中文)')).toBeInTheDocument()
    expect(screen.queryByLabelText('說明')).not.toBeInTheDocument()
    expect(screen.getByText('封面')).toBeInTheDocument()
  })

  it('shows an existing cover and uses the caption as its alt text', async () => {
    const user = userEvent.setup()
    render(<ProjectCover imageUrl="https://cdn.example.com/projects/hero.webp" imageAlt="Launch" />)

    const image = screen.getByRole('img', { name: 'Launch' })
    expect(image).toHaveAttribute('src', 'https://cdn.example.com/projects/hero.webp')
    expect(screen.getByRole('button', { name: 'Replace cover' })).toBeInTheDocument()
    expect(screen.queryByText('No cover image')).not.toBeInTheDocument()
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Caption'))
    await user.type(screen.getByLabelText('Caption'), 'Desk shot')
    expect(screen.getByRole('img', { name: 'Desk shot' })).toBeInTheDocument()
    expect(screen.getByText('This cover change is not saved yet. Click Save Project below to finish.')).toHaveClass('ant-typography-danger')

    await user.clear(screen.getByLabelText('Caption'))
    await user.type(screen.getByLabelText('Caption'), 'Launch')
    await user.type(screen.getByLabelText('Caption (繁體中文)'), '發布')
    expect(screen.getByRole('img', { name: 'Launch' })).toBeInTheDocument()
    expect(screen.getByText('This cover change is not saved yet. Click Save Project below to finish.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove cover' }))
    const confirmButtons = await screen.findAllByRole('button', { name: 'Remove cover' })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(screen.getByText('No cover image')).toBeInTheDocument()
    const hint = screen.getByText('This cover change is not saved yet. Click Save Project below to finish.')
    expect(hint).toHaveClass('ant-typography-danger')
  })

  it('rejects a selected file over 5MB before opening the cropper', async () => {
    const user = userEvent.setup()
    render(<ProjectCover />)

    const input = document.querySelector('input[type="file"]')
    expect(input).toBeInstanceOf(HTMLInputElement)
    const file = new File([new Uint8Array(MAX_COVER_UPLOAD_BYTES + 1)], 'huge.png', { type: 'image/png' })
    await user.upload(input as HTMLInputElement, file)

    expect(await screen.findByText(COVER_SELECTED_TOO_LARGE_ERROR)).toBeInTheDocument()
    expect(screen.queryByText(/Cropping made this image larger/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Crop cover' })).not.toBeInTheDocument()
    expect(screen.getByText('No cover image')).toBeInTheDocument()
  })
})
