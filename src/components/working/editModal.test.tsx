import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EditModal from './editModal'

const pathnameRef = vi.hoisted(() => ({ current: '/zh-HK/overview/workingexperience' }))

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

describe('working experience edit modal titles', () => {
  beforeEach(() => {
    pathnameRef.current = '/zh-HK/overview/workingexperience'
  })

  it('keeps multilingual field titles and validation names fixed in the Traditional Chinese UI', async () => {
    const user = userEvent.setup()
    render(
      <EditModal
        title="add a Experience"
        isOpen
        confirmLoading={false}
        editColumns={[{ name: 'startDate' }, { name: 'jobTitle' }, { name: 'jobTitleZhHk', require: false }, { name: 'jobTitleZhCn', require: false }, { name: 'company' }, { name: 'location' }]}
        editData={null}
        onClose={() => undefined}
        onSave={async () => undefined}
      />
    )

    expect(screen.getByLabelText('job title')).toBeInTheDocument()
    expect(screen.getByLabelText('job title (繁體中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('job title (简体中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('company')).toBeInTheDocument()
    expect(screen.getByLabelText('location')).toBeInTheDocument()
    expect(screen.getByLabelText('開始日期')).toBeInTheDocument()
    expect(screen.queryByLabelText('職位')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /確\s*定/ }))
    expect(await screen.findByText('請填寫job title')).toBeInTheDocument()
    expect(screen.getByText('請填寫開始日期')).toBeInTheDocument()
  })
})
