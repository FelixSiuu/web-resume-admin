import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import ProjectForm from './ProjectForm'

beforeAll(() => {
  const original = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudoElt?: string | null) => {
    if (pseudoElt) {
      return { getPropertyValue: () => '' } as unknown as CSSStyleDeclaration
    }
    return original(element)
  })
})

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() })
}))

const { detail, addProject } = vi.hoisted(() => ({
  addProject: vi.fn().mockResolvedValue(undefined),
  detail: {
    slug: 'portfolio',
    sortOrder: 1,
    name: 'Portfolio',
    value: 'Shipped',
    summary: 'A public site',
    stacks: ['TypeScript'],
    featured: false,
    createTime: '2026-01-01T00:00:00Z',
    updateTime: '2026-01-02T00:00:00Z'
  } satisfies ProjectDetail
}))

vi.mock('@/hooks/useProjectsHooks', () => ({
  useProjectDetailQuery: () => ({ detail, isLoadingDetail: false }),
  useProjectMutations: () => ({
    addProject,
    editProject: vi.fn(),
    confirmLoading: false
  })
}))

describe('ProjectForm cover', () => {
  it('shows the cover placeholder on create and does not offer an is-cover checkbox', () => {
    render(<ProjectForm mode="add" />)

    expect(screen.getByText('No cover image')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upload cover' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /cover|hero/i })).not.toBeInTheDocument()
  })

  it('keeps the placeholder on edit when detail has no cover field', () => {
    render(<ProjectForm mode="edit" slug="portfolio" />)

    expect(screen.getByText('No cover image')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Portfolio')).toBeInTheDocument()
  })

  it('saves project fields without a cover payload', async () => {
    const user = userEvent.setup()
    addProject.mockClear()
    render(<ProjectForm mode="add" />)

    await user.type(screen.getByLabelText('Slug'), 'portfolio')
    await user.type(screen.getByLabelText('Name'), 'Portfolio')
    await user.type(screen.getByLabelText('Value'), 'Shipped')
    await user.type(screen.getByLabelText('Summary'), 'A public site')
    await user.type(screen.getByLabelText('Stack Name'), 'TypeScript')
    await user.type(screen.getByLabelText('Caption'), 'Desk shot')
    await user.click(screen.getByRole('button', { name: 'Create Project' }))

    expect(addProject).toHaveBeenCalledWith({
      slug: 'portfolio',
      name: 'Portfolio',
      value: 'Shipped',
      summary: 'A public site',
      featured: false,
      role: null,
      duration: null,
      challenge: null,
      solution: null,
      impact: null,
      liveUrl: null,
      repoUrl: null,
      stacks: [{ stackName: 'TypeScript' }]
    })
  })
})