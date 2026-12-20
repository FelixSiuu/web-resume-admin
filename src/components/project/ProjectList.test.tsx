import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import ProjectList from './ProjectList'

beforeAll(() => {
  const original = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudoElt?: string | null) => {
    if (pseudoElt) {
      return { getPropertyValue: () => '' } as unknown as CSSStyleDeclaration
    }
    return original(element)
  })
})

const projects: Project[] = [
  {
    slug: 'with-cover',
    sortOrder: 1,
    name: 'With cover',
    nameZhHk: '有封面',
    nameZhCn: '有封面',
    value: 'One',
    valueZhHk: null,
    valueZhCn: null,
    summary: 'Has a thumbnail',
    summaryZhHk: null,
    summaryZhCn: null,
    stacks: [],
    featured: false,
    createTime: '2026-01-01T00:00:00Z',
    updateTime: '2026-01-02T00:00:00Z',
    heroImage: { url: 'https://cdn.example.com/thumb.webp', caption: 'Thumb alt', captionZhHk: '縮圖', captionZhCn: null }
  },
  {
    slug: 'no-cover',
    sortOrder: 2,
    name: 'No cover',
    nameZhHk: null,
    nameZhCn: null,
    value: 'Two',
    valueZhHk: null,
    valueZhCn: null,
    summary: 'No thumbnail',
    summaryZhHk: null,
    summaryZhCn: null,
    stacks: [],
    featured: false,
    createTime: '2026-01-01T00:00:00Z',
    updateTime: '2026-01-02T00:00:00Z',
    heroImage: null
  }
]

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/overview/projects',
  useRouter: () => ({ push: vi.fn() })
}))

vi.mock('@/hooks/useProjectsHooks', () => ({
  useProjectListQuery: () => ({ list: projects, isLoadingList: false }),
  useProjectMutations: () => ({
    deleteProject: vi.fn(),
    reorderProjects: vi.fn(),
    isDeleteLoading: false,
    isReorderLoading: false
  })
}))

describe('ProjectList cover thumbnail', () => {
  it('shows heroImage.url when present and leaves a project without a cover unchanged', () => {
    render(<ProjectList />)

    const thumbnail = screen.getByRole('img', { name: 'Thumb alt' })
    expect(thumbnail).toHaveAttribute('src', 'https://cdn.example.com/thumb.webp')
    expect(screen.getByRole('heading', { name: 'With cover' })).toBeInTheDocument()
    expect(screen.queryByText('有封面')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'No cover' })).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'No cover' })).not.toBeInTheDocument()
  })
})
