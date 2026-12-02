import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import ProjectCover from './ProjectCover'
import { COVER_CROP_TOO_LARGE_ERROR, COVER_SELECTED_TOO_LARGE_ERROR } from '@/utils/projectCover'

beforeAll(() => {
  const original = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudoElt?: string | null) => {
    if (pseudoElt) {
      return { getPropertyValue: () => '' } as unknown as CSSStyleDeclaration
    }
    return original(element)
  })
})

vi.mock('antd-img-crop', async () => {
  const { cloneElement, isValidElement } = await import('react')
  return {
    default: ({
      children,
      beforeCrop
    }: {
      children: React.ReactElement<{ beforeUpload?: (file: File) => unknown }>
      beforeCrop?: (file: File) => boolean | Promise<boolean>
    }) => {
      if (!isValidElement(children)) return children
      const beforeUpload = children.props.beforeUpload
      return cloneElement(children, {
        beforeUpload: async (file: File) => {
          const allowed = (await beforeCrop?.(file)) !== false
          const exported = allowed ? new File([new Uint8Array(5 * 1024 * 1024 + 1)], file.name, { type: file.type }) : file
          return beforeUpload?.(exported)
        }
      })
    }
  }
})

describe('ProjectCover after crop export', () => {
  it('rejects a cropped file over 5MB without the selected-file size message', async () => {
    const user = userEvent.setup()
    const onDraftChange = vi.fn()
    render(<ProjectCover onDraftChange={onDraftChange} />)

    const input = document.querySelector('input[type="file"]')
    expect(input).toBeInstanceOf(HTMLInputElement)
    const original = new File([new Uint8Array(32 * 1024)], 'screenshot.png', { type: 'image/png' })
    await user.upload(input as HTMLInputElement, original)

    expect(await screen.findByText(COVER_CROP_TOO_LARGE_ERROR)).toBeInTheDocument()
    expect(screen.queryByText(COVER_SELECTED_TOO_LARGE_ERROR)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear selected cover' })).not.toBeInTheDocument()
    expect(screen.getByText('No cover image')).toBeInTheDocument()
    expect(onDraftChange).not.toHaveBeenCalledWith(expect.objectContaining({ file: expect.any(File) }))
  })
})
