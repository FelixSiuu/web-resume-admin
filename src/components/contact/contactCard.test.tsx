import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ContactCard from './contactCard'
import { MAX_AVATAR_SIZE } from '@/utils/avatar'

const pathnameRef = vi.hoisted(() => ({ current: '/en/overview/contact' }))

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

vi.mock('@/utils/avatar', async () => {
  const actual = await vi.importActual<typeof import('@/utils/avatar')>('@/utils/avatar')
  return {
    ...actual,
    cropAvatarToSquare: vi.fn(async (file: File) => file)
  }
})

const updateContactMock = vi.fn()
const uploadAvatarMock = vi.fn()
const removeAvatarMock = vi.fn()
let mockData: Contact | undefined
let mockAvatarPreview: string | null

vi.mock('@/hooks/useContactHooks', () => ({
  default: () => ({
    data: mockData,
    isLoading: false,
    updateContact: updateContactMock,
    isUpdateLoading: false
  })
}))

vi.mock('@/hooks/useAvatarHooks', () => ({
  default: () => ({
    avatarPreview: mockAvatarPreview,
    isAvatarLoading: false,
    uploadAvatar: uploadAvatarMock,
    isUploadingAvatar: false,
    removeAvatar: removeAvatarMock,
    isRemovingAvatar: false
  })
}))

const loadedContact = (overrides: Partial<Contact> = {}): Contact => ({
  displayName: 'Felix',
  title: 'Engineer',
  titleZhHk: '工程師',
  titleZhCn: '工程师',
  email: 'felix@example.com',
  phone: '12345678',
  address: 'Hong Kong',
  addressZhHk: '九龍',
  addressZhCn: '九龙',
  socialLinks: null,
  publicMap: {
    displayName: false,
    title: true,
    email: false,
    phone: false,
    address: false
  },
  createTime: null,
  updateTime: null,
  ...overrides
})

const publicCheckboxFor = (label: string) => {
  const row = screen.getByLabelText(label).closest('.grid')
  if (!row) throw new Error(`No public row for ${label}`)
  return within(row as HTMLElement).getByRole('checkbox', { name: 'Public' })
}

describe('ContactCard', () => {
  beforeEach(() => {
    pathnameRef.current = '/en/overview/contact'
    mockData = undefined
    mockAvatarPreview = null
    updateContactMock.mockClear()
    uploadAvatarMock.mockClear()
    removeAvatarMock.mockClear()
  })

  it('submits normalized contact payload', async () => {
    render(<ContactCard />)

    fireEvent.change(screen.getByLabelText('Display Name'), {
      target: { value: '  Felix Siu  ' }
    })
    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: '  Frontend Engineer ' }
    })
    fireEvent.change(screen.getByLabelText('Title (繁體中文)'), {
      target: { value: '  前端工程師  ' }
    })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'felix@example.com' }
    })
    fireEvent.change(screen.getByLabelText('Phone'), {
      target: { value: '  ' }
    })
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: '  Kowloon  ' }
    })
    fireEvent.change(screen.getByLabelText('Address (简体中文)'), {
      target: { value: '  九龙  ' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Contact' }))

    await waitFor(() => {
      expect(updateContactMock).toHaveBeenCalledTimes(1)
    })

    expect(updateContactMock).toHaveBeenCalledWith({
      displayName: 'Felix Siu',
      title: 'Frontend Engineer',
      titleZhHk: '前端工程師',
      titleZhCn: null,
      email: 'felix@example.com',
      phone: null,
      address: 'Kowloon',
      addressZhHk: null,
      addressZhCn: '九龙',
      socialLinks: null,
      publicMap: {
        displayName: false,
        title: false,
        email: false,
        phone: false,
        address: false
      }
    })
    expect(screen.getAllByRole('checkbox', { name: 'Public' })).toHaveLength(5)
    expect(screen.queryByLabelText('Display Name (繁體中文)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Email (繁體中文)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Phone (繁體中文)')).not.toBeInTheDocument()
  })

  it('keeps multilingual field titles fixed when the UI language is Traditional Chinese', () => {
    pathnameRef.current = '/zh-HK/overview/contact'
    render(<ContactCard />)

    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(screen.getByLabelText('Title (繁體中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('Title (简体中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('Address')).toBeInTheDocument()
    expect(screen.getByLabelText('Address (繁體中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('Address (简体中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('顯示名稱')).toBeInTheDocument()
    expect(screen.queryByLabelText('職稱')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('地址')).not.toBeInTheDocument()
  })

  it('shows fetched contact values in form', async () => {
    mockData = loadedContact()

    render(<ContactCard />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('Felix')).toBeInTheDocument()
      expect(screen.getByDisplayValue('Engineer')).toBeInTheDocument()
      expect(screen.getByDisplayValue('工程師')).toBeInTheDocument()
      expect(screen.getByDisplayValue('工程师')).toBeInTheDocument()
      expect(screen.getByDisplayValue('felix@example.com')).toBeInTheDocument()
      expect(screen.getByDisplayValue('12345678')).toBeInTheDocument()
      expect(screen.getByDisplayValue('Hong Kong')).toBeInTheDocument()
      expect(screen.getByDisplayValue('九龍')).toBeInTheDocument()
      expect(screen.getByDisplayValue('九龙')).toBeInTheDocument()
    })
  })

  it('keeps the other languages when one language is edited', async () => {
    mockData = loadedContact()
    updateContactMock.mockResolvedValueOnce(undefined)

    render(<ContactCard />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('工程師')).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText('Title (简体中文)'), {
      target: { value: '软件工程师' }
    })
    fireEvent.click(publicCheckboxFor('Address'))
    fireEvent.click(screen.getByRole('button', { name: 'Save Contact' }))

    await waitFor(() => {
      expect(updateContactMock).toHaveBeenCalledTimes(1)
    })

    expect(updateContactMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Engineer',
        titleZhHk: '工程師',
        titleZhCn: '软件工程师',
        address: 'Hong Kong',
        addressZhHk: '九龍',
        addressZhCn: '九龙',
        publicMap: expect.objectContaining({
          title: true,
          address: true
        })
      })
    )
    expect(updateContactMock.mock.calls[0][0].publicMap).not.toHaveProperty('titleZhHk')
    expect(updateContactMock.mock.calls[0][0].publicMap).not.toHaveProperty('addressZhCn')
  })

  it('clears one language without clearing the others', async () => {
    mockData = loadedContact()

    render(<ContactCard />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('九龍')).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText('Title (繁體中文)'), {
      target: { value: '   ' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Contact' }))

    await waitFor(() => {
      expect(updateContactMock).toHaveBeenCalledTimes(1)
    })

    expect(updateContactMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Engineer',
        titleZhHk: null,
        titleZhCn: '工程师',
        address: 'Hong Kong',
        addressZhHk: '九龍',
        addressZhCn: '九龙'
      })
    )
  })

  it('shows reloaded language values and leaves language fields without a public toggle', async () => {
    mockData = loadedContact({
      titleZhHk: null,
      addressZhCn: ''
    })

    render(<ContactCard />)

    await waitFor(() => {
      expect(screen.getByLabelText('Title (繁體中文)')).toHaveValue('')
      expect(screen.getByLabelText('Title (简体中文)')).toHaveValue('工程师')
      expect(screen.getByLabelText('Address (繁體中文)')).toHaveValue('九龍')
      expect(screen.getByLabelText('Address (简体中文)')).toHaveValue('')
    })

    expect(publicCheckboxFor('Title')).toBeChecked()
    expect(publicCheckboxFor('Address')).not.toBeChecked()
    expect(screen.getByLabelText('Title (繁體中文)').closest('.ant-form-item')?.querySelector('[type="checkbox"]')).toBeNull()
    expect(screen.getByLabelText('Address (简体中文)').closest('.ant-form-item')?.querySelector('[type="checkbox"]')).toBeNull()
  })

  it('shows remove avatar button when avatar preview exists', () => {
    mockAvatarPreview = 'data:image/png;base64,mock'

    render(<ContactCard />)

    expect(screen.getByAltText('Avatar preview')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Avatar' })).toBeInTheDocument()
  })

  it('rejects oversized avatar file and does not call upload api', async () => {
    const user = userEvent.setup()
    const { container } = render(<ContactCard />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    const invalidFile = new File(['a'.repeat(MAX_AVATAR_SIZE + 1)], 'avatar.png', { type: 'image/png' })
    await user.upload(input, invalidFile)

    await waitFor(() => {
      expect(uploadAvatarMock).not.toHaveBeenCalled()
    })
  })

  it('rejects invalid avatar format and does not call upload api', async () => {
    const user = userEvent.setup()
    const { container } = render(<ContactCard />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    const invalidFile = new File(['avatar'], 'avatar.gif', { type: 'image/gif' })
    await user.upload(input, invalidFile)

    await waitFor(() => {
      expect(uploadAvatarMock).not.toHaveBeenCalled()
    })
  })

  it('accepts jpg and jpeg, and rejects webp', async () => {
    const { container } = render(<ContactCard />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    expect(input.accept).toBe('.jpg,.jpeg,.png,image/jpeg,image/png')
    expect(screen.getByText('Allowed formats: JPG / JPEG / PNG, max 2MB.')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.upload(input, new File(['avatar'], 'avatar.webp', { type: 'image/webp' }))

    await waitFor(() => {
      expect(uploadAvatarMock).not.toHaveBeenCalled()
    })

    await user.upload(input, new File(['avatar'], 'avatar.jpeg', { type: 'image/jpeg' }))

    await waitFor(() => {
      expect(uploadAvatarMock).toHaveBeenCalledTimes(1)
    })
  })

  it('uploads avatar successfully without a manual preview refetch', async () => {
    uploadAvatarMock.mockResolvedValueOnce(undefined)

    const user = userEvent.setup()
    const { container } = render(<ContactCard />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    const validFile = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    await user.upload(input, validFile)

    await waitFor(() => {
      expect(uploadAvatarMock).toHaveBeenCalledTimes(1)
    })
  })

  it('keeps flow safe when upload fails', async () => {
    uploadAvatarMock.mockRejectedValueOnce(new Error('upload failed'))

    const user = userEvent.setup()
    const { container } = render(<ContactCard />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    const validFile = new File(['avatar'], 'avatar.png', { type: 'image/png' })
    await user.upload(input, validFile)

    await waitFor(() => {
      expect(uploadAvatarMock).toHaveBeenCalledTimes(1)
    })
  })
})
