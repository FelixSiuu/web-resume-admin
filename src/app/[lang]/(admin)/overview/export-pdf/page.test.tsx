import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ExportPdfPage from './page'

const { getResumePreviewMock, exportResumeMock } = vi.hoisted(() => ({
  getResumePreviewMock: vi.fn(),
  exportResumeMock: vi.fn()
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/zh-HK/overview/export-pdf',
  useRouter: () => ({
    push: vi.fn()
  })
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: () => ({
    user: { username: 'felix' }
  })
}))

vi.mock('@/services/resume.service', () => ({
  resumeService: {
    getResumePreview: (...args: unknown[]) => getResumePreviewMock(...args),
    exportResume: (...args: unknown[]) => exportResumeMock(...args)
  }
}))

describe('Export PDF page', () => {
  beforeEach(() => {
    getResumePreviewMock.mockReset()
    exportResumeMock.mockReset()
    getResumePreviewMock.mockResolvedValue(new Blob(['%PDF-1.4'], { type: 'application/pdf' }))
  })

  it('loads the preview once and does not keep requesting resume', async () => {
    render(<ExportPdfPage />)

    expect(await screen.findByTitle('履歷 PDF 預覽')).toBeInTheDocument()

    await waitFor(() => {
      expect(getResumePreviewMock).toHaveBeenCalledTimes(1)
    })

    await new Promise((resolve) => {
      setTimeout(resolve, 150)
    })

    expect(getResumePreviewMock).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('heading', { name: '履歷預覽' })).toBeInTheDocument()
  })
})
