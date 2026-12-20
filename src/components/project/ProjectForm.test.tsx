import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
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
          await beforeCrop?.(file)
          return beforeUpload?.(file)
        }
      })
    }
  }
})

const { push, addProject, editProject, uploadHeroImage, deleteHeroImage, updateHeroCaption, detailState, baseDetail } = vi.hoisted(() => {
  const baseDetail = {
    slug: 'portfolio',
    sortOrder: 1,
    name: 'Portfolio',
    nameZhHk: null,
    nameZhCn: null,
    value: 'Shipped',
    valueZhHk: null,
    valueZhCn: null,
    summary: 'A public site',
    summaryZhHk: null,
    summaryZhCn: null,
    roleZhHk: null,
    roleZhCn: null,
    durationZhHk: null,
    durationZhCn: null,
    challengeZhHk: null,
    challengeZhCn: null,
    solutionZhHk: null,
    solutionZhCn: null,
    impactZhHk: null,
    impactZhCn: null,
    stacks: ['TypeScript'],
    featured: false,
    createTime: '2026-01-01T00:00:00Z',
    updateTime: '2026-01-02T00:00:00Z',
    heroImage: null
  } satisfies ProjectDetail

  return {
    push: vi.fn(),
    addProject: vi.fn(),
    editProject: vi.fn(),
    uploadHeroImage: vi.fn(),
    deleteHeroImage: vi.fn(),
    updateHeroCaption: vi.fn(),
    baseDetail,
    detailState: { detail: { ...baseDetail } as ProjectDetail }
  }
})

const pathnameRef = vi.hoisted(() => ({ current: '/en/overview/projects/new' }))

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({ push })
}))

vi.mock('@/hooks/useProjectsHooks', () => ({
  useProjectDetailQuery: () => ({ detail: detailState.detail, isLoadingDetail: false }),
  useProjectMutations: () => ({
    addProject,
    editProject,
    uploadHeroImage,
    deleteHeroImage,
    updateHeroCaption,
    confirmLoading: false
  })
}))

const fillCreateForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText('Slug'), 'portfolio')
  await user.type(screen.getByLabelText('Name'), 'Portfolio')
  await user.type(screen.getByLabelText('Value'), 'Shipped')
  await user.type(screen.getByLabelText('Summary'), 'A public site')
  await user.type(screen.getByLabelText('Stack Name'), 'TypeScript')
}

const selectCover = async (user: ReturnType<typeof userEvent.setup>) => {
  const input = document.querySelector('input[type="file"]')
  expect(input).toBeInstanceOf(HTMLInputElement)
  const file = new File(['cover'], 'cover.png', { type: 'image/png' })
  await user.upload(input as HTMLInputElement, file)
  expect(await screen.findByRole('button', { name: 'Clear selected cover' })).toBeInTheDocument()
  expect(screen.getByText(/This cover change is not saved yet/)).toBeInTheDocument()
  return file
}

describe('ProjectForm cover', () => {
  beforeEach(() => {
    pathnameRef.current = '/en/overview/projects/new'
    detailState.detail = { ...baseDetail }
    push.mockReset()
    addProject.mockReset()
    addProject.mockResolvedValue(undefined)
    editProject.mockReset()
    editProject.mockResolvedValue(undefined)
    uploadHeroImage.mockReset()
    uploadHeroImage.mockResolvedValue('Cover uploaded')
    deleteHeroImage.mockReset()
    deleteHeroImage.mockResolvedValue('Cover removed')
    updateHeroCaption.mockReset()
    updateHeroCaption.mockResolvedValue('Caption updated')
  })

  it('shows the cover placeholder on create and does not offer an is-cover checkbox', () => {
    render(<ProjectForm mode="add" />)

    expect(screen.getByText('No cover image')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upload cover' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /cover|hero/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()
  })

  it('does not stage or upload a cover larger than 5MB', async () => {
    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)

    const input = document.querySelector('input[type="file"]')
    expect(input).toBeInstanceOf(HTMLInputElement)
    const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'screenshot.png', { type: 'image/png' })
    await user.upload(input as HTMLInputElement, file)

    expect(await screen.findByText('The file you selected is larger than 5MB and was not uploaded. Choose a smaller image.')).toBeInTheDocument()
    expect(screen.queryByText(/Cropping made this image larger/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear selected cover' })).not.toBeInTheDocument()
    expect(uploadHeroImage).not.toHaveBeenCalled()
  })

  it('shows a red unsaved hint for a staged cover and hides it when that file is cleared', async () => {
    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)

    await selectCover(user)
    const hint = screen.getByText('This cover change is not saved yet. Click Create Project below to finish.')
    expect(hint).toHaveClass('ant-typography-danger')

    await user.click(screen.getByRole('button', { name: 'Clear selected cover' }))
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()
    expect(uploadHeroImage).not.toHaveBeenCalled()
  })

  it('keeps the placeholder on edit when heroImage is null', () => {
    render(<ProjectForm mode="edit" slug="portfolio" />)

    expect(screen.getByText('No cover image')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Portfolio')).toBeInTheDocument()
  })

  it('shows the detail cover url and caption', () => {
    detailState.detail = {
      ...baseDetail,
      heroImage: { url: 'https://cdn.example.com/hero.webp', caption: 'Launch', captionZhHk: null, captionZhCn: null }
    }

    render(<ProjectForm mode="edit" slug="portfolio" />)

    const image = screen.getByRole('img', { name: 'Launch' })
    expect(image).toHaveAttribute('src', 'https://cdn.example.com/hero.webp')
    expect(screen.getByDisplayValue('Launch')).toBeInTheDocument()
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()
  })

  it('saves project fields without a cover payload or hero upload when no file is stored', async () => {
    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)

    await fillCreateForm(user)
    await user.type(screen.getByLabelText('Caption'), 'Desk shot')
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create Project' }))

    await waitFor(() => expect(addProject).toHaveBeenCalledTimes(1))
    expect(addProject).toHaveBeenCalledWith({
      slug: 'portfolio',
      name: 'Portfolio',
      nameZhHk: null,
      nameZhCn: null,
      value: 'Shipped',
      valueZhHk: null,
      valueZhCn: null,
      summary: 'A public site',
      summaryZhHk: null,
      summaryZhCn: null,
      featured: false,
      role: null,
      roleZhHk: null,
      roleZhCn: null,
      duration: null,
      durationZhHk: null,
      durationZhCn: null,
      challenge: null,
      challengeZhHk: null,
      challengeZhCn: null,
      solution: null,
      solutionZhHk: null,
      solutionZhCn: null,
      impact: null,
      impactZhHk: null,
      impactZhCn: null,
      liveUrl: null,
      repoUrl: null,
      stacks: [{ stackName: 'TypeScript' }]
    })
    expect(uploadHeroImage).not.toHaveBeenCalled()
    expect(deleteHeroImage).not.toHaveBeenCalled()
    expect(updateHeroCaption).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/en/overview/projects')
  })

  it('creates the project before uploading the cropped file', async () => {
    let releaseCreate: () => void = () => undefined
    addProject.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseCreate = () => resolve()
        })
    )

    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)
    await fillCreateForm(user)
    await user.type(screen.getByLabelText('Caption'), 'Desk shot')
    await selectCover(user)
    await user.click(screen.getByRole('button', { name: 'Create Project' }))

    await waitFor(() => expect(addProject).toHaveBeenCalledTimes(1))
    expect(uploadHeroImage).not.toHaveBeenCalled()

    releaseCreate()

    await waitFor(() => expect(uploadHeroImage).toHaveBeenCalledTimes(1))
    expect(uploadHeroImage).toHaveBeenCalledWith({
      slug: 'portfolio',
      file: expect.any(File),
      image: { caption: 'Desk shot', captionZhHk: null, captionZhCn: null }
    })
    expect(uploadHeroImage.mock.invocationCallOrder[0]).toBeGreaterThan(addProject.mock.invocationCallOrder[0])
    expect(await screen.findByText('Cover uploaded')).toBeInTheDocument()
    expect(push).toHaveBeenCalledWith('/en/overview/projects')
  })

  it('does not upload when project create fails', async () => {
    addProject.mockRejectedValueOnce(new Error('Slug taken'))

    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)
    await fillCreateForm(user)
    await selectCover(user)
    await user.click(screen.getByRole('button', { name: 'Create Project' }))

    expect(await screen.findByText('Slug taken')).toBeInTheDocument()
    expect(uploadHeroImage).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })

  it('keeps the created project and opens the edit page when the hero upload fails', async () => {
    uploadHeroImage.mockRejectedValueOnce(new Error('Cover rejected'))

    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)
    await fillCreateForm(user)
    await selectCover(user)
    await user.click(screen.getByRole('button', { name: 'Create Project' }))

    expect(await screen.findByText('Cover rejected')).toBeInTheDocument()
    expect(addProject).toHaveBeenCalledTimes(1)
    expect(uploadHeroImage).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith('/en/overview/projects/portfolio')
  })

  it('updates the project before uploading to the new slug', async () => {
    const user = userEvent.setup()
    render(<ProjectForm mode="edit" slug="portfolio" />)

    const slugInput = screen.getByLabelText('Slug')
    await user.clear(slugInput)
    await user.type(slugInput, 'portfolio-2')
    await selectCover(user)
    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    await waitFor(() => expect(uploadHeroImage).toHaveBeenCalledTimes(1))
    expect(editProject).toHaveBeenCalledWith({
      slug: 'portfolio',
      postBody: expect.objectContaining({ slug: 'portfolio-2' })
    })
    expect(editProject.mock.calls[0][0].postBody.heroImage).toBeUndefined()
    expect(uploadHeroImage).toHaveBeenCalledWith({
      slug: 'portfolio-2',
      file: expect.any(File)
    })
    expect(uploadHeroImage.mock.invocationCallOrder[0]).toBeGreaterThan(editProject.mock.invocationCallOrder[0])
    expect(deleteHeroImage).not.toHaveBeenCalled()
    expect(updateHeroCaption).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/en/overview/projects')
  })

  it('updates a changed caption only after the project save, and clears it with an empty string', async () => {
    detailState.detail = {
      ...baseDetail,
      heroImage: { url: 'https://cdn.example.com/hero.webp', caption: 'Launch', captionZhHk: null, captionZhCn: null }
    }

    const user = userEvent.setup()
    render(<ProjectForm mode="edit" slug="portfolio" />)
    const caption = screen.getByLabelText('Caption')
    await user.clear(caption)
    await user.type(caption, 'Updated alt')
    expect(screen.getByText('This cover change is not saved yet. Click Save Project below to finish.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    await waitFor(() => expect(updateHeroCaption).toHaveBeenCalledTimes(1))
    expect(editProject).toHaveBeenCalledTimes(1)
    expect(updateHeroCaption).toHaveBeenCalledWith({
      slug: 'portfolio',
      image: { caption: 'Updated alt', captionZhHk: '', captionZhCn: '' }
    })
    expect(updateHeroCaption.mock.invocationCallOrder[0]).toBeGreaterThan(editProject.mock.invocationCallOrder[0])
    expect(uploadHeroImage).not.toHaveBeenCalled()
    expect(deleteHeroImage).not.toHaveBeenCalled()
    expect(await screen.findByText('Caption updated')).toBeInTheDocument()

    updateHeroCaption.mockClear()
    editProject.mockClear()
    await user.clear(screen.getByLabelText('Caption'))
    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    await waitFor(() =>
      expect(updateHeroCaption).toHaveBeenCalledWith({
        slug: 'portfolio',
        image: { caption: '', captionZhHk: '', captionZhCn: '' }
      })
    )
    expect(uploadHeroImage).not.toHaveBeenCalled()
    expect(deleteHeroImage).not.toHaveBeenCalled()
  })

  it('does not update the caption when it is unchanged, and keeps the project if the caption PUT fails', async () => {
    detailState.detail = {
      ...baseDetail,
      heroImage: { url: 'https://cdn.example.com/hero.webp', caption: 'Launch', captionZhHk: null, captionZhCn: null }
    }

    const user = userEvent.setup()
    const { unmount } = render(<ProjectForm mode="edit" slug="portfolio" />)
    expect(screen.getByDisplayValue('Launch')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    await waitFor(() => expect(editProject).toHaveBeenCalledTimes(1))
    expect(updateHeroCaption).not.toHaveBeenCalled()
    expect(await screen.findByText('Edit success!!')).toBeInTheDocument()

    unmount()
    push.mockClear()
    editProject.mockClear()
    updateHeroCaption.mockRejectedValueOnce(new Error('Caption rejected'))
    render(<ProjectForm mode="edit" slug="portfolio" />)
    await user.clear(screen.getByLabelText('Caption'))
    await user.type(screen.getByLabelText('Caption'), 'Updated alt')
    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    expect(await screen.findByText('Caption rejected')).toBeInTheDocument()
    expect(editProject).toHaveBeenCalled()
    expect(push).not.toHaveBeenCalledWith('/en/overview/projects')
    expect(screen.getByRole('button', { name: 'Save Project' })).toBeInTheDocument()
  })

  it('deletes a removed cover only after the project update, using the new slug', async () => {
    detailState.detail = {
      ...baseDetail,
      heroImage: { url: 'https://cdn.example.com/hero.webp', caption: 'Launch', captionZhHk: null, captionZhCn: null }
    }

    const user = userEvent.setup()
    render(<ProjectForm mode="edit" slug="portfolio" />)
    await user.clear(screen.getByLabelText('Slug'))
    await user.type(screen.getByLabelText('Slug'), 'portfolio-2')
    await user.click(screen.getByRole('button', { name: 'Remove cover' }))
    const confirmButtons = await screen.findAllByRole('button', { name: 'Remove cover' })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(screen.getByText('No cover image')).toBeInTheDocument()
    expect(screen.getByText('This cover change is not saved yet. Click Save Project below to finish.')).toHaveClass('ant-typography-danger')

    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    await waitFor(() => expect(deleteHeroImage).toHaveBeenCalledWith('portfolio-2'))
    expect(editProject).toHaveBeenCalledWith({
      slug: 'portfolio',
      postBody: expect.objectContaining({ slug: 'portfolio-2' })
    })
    expect(deleteHeroImage.mock.invocationCallOrder[0]).toBeGreaterThan(editProject.mock.invocationCallOrder[0])
    expect(uploadHeroImage).not.toHaveBeenCalled()
    expect(updateHeroCaption).not.toHaveBeenCalled()
    expect(await screen.findByText('Cover removed')).toBeInTheDocument()
  })

  it('sends empty language fields as null and does not copy English into them', async () => {
    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)

    await fillCreateForm(user)
    await user.type(screen.getByLabelText('Name (繁體中文)'), '作品集')
    await user.type(screen.getByLabelText('Summary (简体中文)'), '简体摘要')
    await user.click(screen.getByRole('button', { name: 'Create Project' }))

    await waitFor(() => expect(addProject).toHaveBeenCalledTimes(1))
    expect(addProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Portfolio',
        nameZhHk: '作品集',
        nameZhCn: null,
        value: 'Shipped',
        valueZhHk: null,
        valueZhCn: null,
        summary: 'A public site',
        summaryZhHk: null,
        summaryZhCn: '简体摘要',
        roleZhHk: null,
        roleZhCn: null
      })
    )
    expect(addProject.mock.calls[0][0].nameZhCn).not.toBe('Portfolio')
    expect(addProject.mock.calls[0][0].summaryZhHk).not.toBe('A public site')
  })

  it('keeps multilingual field titles fixed and localizes required messages when the UI language is Traditional Chinese', async () => {
    pathnameRef.current = '/zh-HK/overview/projects/new'
    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)

    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByLabelText('Name (繁體中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('Value (简体中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('Caption')).toBeInTheDocument()
    expect(screen.getByLabelText('Caption (繁體中文)')).toBeInTheDocument()
    expect(screen.getByLabelText('代稱')).toBeInTheDocument()
    expect(screen.queryByLabelText('名稱')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('說明')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '建立專案' }))
    expect(await screen.findByText('請輸入Name！')).toBeInTheDocument()
    expect(screen.getByText('請輸入Value！')).toBeInTheDocument()
    expect(screen.getByText('請輸入Summary！')).toBeInTheDocument()
    expect(screen.queryByText('請輸入名稱！')).not.toBeInTheDocument()
    expect(screen.queryByText('Please input name!')).not.toBeInTheDocument()
  })

  it('localizes Name, Value, and Summary required messages for English and Simplified Chinese without renaming the fields', async () => {
    const user = userEvent.setup()

    pathnameRef.current = '/en/overview/projects/new'
    const { unmount } = render(<ProjectForm mode="add" />)
    await user.click(screen.getByRole('button', { name: 'Create Project' }))
    expect(await screen.findByText('Please Input Name!')).toBeInTheDocument()
    expect(screen.getByText('Please Input Value!')).toBeInTheDocument()
    expect(screen.getByText('Please Input Summary!')).toBeInTheDocument()
    unmount()

    pathnameRef.current = '/zh-CN/overview/projects/new'
    render(<ProjectForm mode="add" />)
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.queryByLabelText('名称')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '创建项目' }))
    expect(await screen.findByText('请输入Name！')).toBeInTheDocument()
    expect(screen.getByText('请输入Value！')).toBeInTheDocument()
    expect(screen.getByText('请输入Summary！')).toBeInTheDocument()
    expect(screen.queryByText('请输入名称！')).not.toBeInTheDocument()
  })

  it('uses the same multiline textarea for Value and its language fields as Summary', () => {
    render(<ProjectForm mode="add" />)

    for (const label of ['Value', 'Value (繁體中文)', 'Value (简体中文)', 'Summary', 'Summary (繁體中文)', 'Summary (简体中文)']) {
      expect(screen.getByLabelText(label).tagName).toBe('TEXTAREA')
    }
    expect(screen.getByLabelText('Name').tagName).toBe('INPUT')
    expect(screen.getByLabelText('Role').tagName).toBe('INPUT')
  })

  it('shows saved language fields and clears one language without clearing the others', async () => {
    detailState.detail = {
      ...baseDetail,
      nameZhHk: '作品集',
      nameZhCn: '项目',
      summaryZhHk: '繁體摘要',
      summaryZhCn: '简体摘要',
      role: 'Engineer',
      roleZhHk: '工程師',
      roleZhCn: '工程师'
    }

    const user = userEvent.setup()
    render(<ProjectForm mode="edit" slug="portfolio" />)

    expect(screen.getByLabelText('Name (繁體中文)')).toHaveValue('作品集')
    expect(screen.getByLabelText('Name (简体中文)')).toHaveValue('项目')
    expect(screen.getByLabelText('Summary (繁體中文)')).toHaveValue('繁體摘要')
    expect(screen.getByLabelText('Summary (简体中文)')).toHaveValue('简体摘要')
    expect(screen.getByLabelText('Role (繁體中文)')).toHaveValue('工程師')
    expect(screen.getByLabelText('Role (简体中文)')).toHaveValue('工程师')
    expect(screen.queryByLabelText('Slug (繁體中文)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Live URL (繁體中文)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Repo URL (简体中文)')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Name (繁體中文)'))
    await user.clear(screen.getByLabelText('Role (简体中文)'))
    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    await waitFor(() => expect(editProject).toHaveBeenCalledTimes(1))
    expect(editProject).toHaveBeenCalledWith({
      slug: 'portfolio',
      postBody: expect.objectContaining({
        name: 'Portfolio',
        nameZhHk: null,
        nameZhCn: '项目',
        summaryZhHk: '繁體摘要',
        summaryZhCn: '简体摘要',
        role: 'Engineer',
        roleZhHk: '工程師',
        roleZhCn: null
      })
    })
    expect(editProject.mock.calls[0][0].postBody.nameZhHk).not.toBe('项目')
    expect(editProject.mock.calls[0][0].postBody.roleZhCn).not.toBe('工程師')
  })

  it('uploads every cover caption language with the file', async () => {
    const user = userEvent.setup()
    render(<ProjectForm mode="add" />)
    await fillCreateForm(user)
    await user.type(screen.getByLabelText('Caption'), 'Desk shot')
    await user.type(screen.getByLabelText('Caption (繁體中文)'), '桌面')
    await user.type(screen.getByLabelText('Caption (简体中文)'), '桌面简')
    await selectCover(user)
    await user.click(screen.getByRole('button', { name: 'Create Project' }))

    await waitFor(() => expect(uploadHeroImage).toHaveBeenCalledTimes(1))
    expect(uploadHeroImage).toHaveBeenCalledWith({
      slug: 'portfolio',
      file: expect.any(File),
      image: { caption: 'Desk shot', captionZhHk: '桌面', captionZhCn: '桌面简' }
    })
    expect(updateHeroCaption).not.toHaveBeenCalled()
  })

  it('clears one saved caption language and keeps the other caption languages', async () => {
    detailState.detail = {
      ...baseDetail,
      heroImage: { url: 'https://cdn.example.com/hero.webp', caption: 'Launch', captionZhHk: '發布', captionZhCn: '发布' }
    }

    const user = userEvent.setup()
    render(<ProjectForm mode="edit" slug="portfolio" />)

    expect(screen.getByLabelText('Caption')).toHaveValue('Launch')
    expect(screen.getByLabelText('Caption (繁體中文)')).toHaveValue('發布')
    expect(screen.getByLabelText('Caption (简体中文)')).toHaveValue('发布')
    expect(screen.queryByText(/not saved yet/i)).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Caption (简体中文)'))
    expect(screen.getByText('This cover change is not saved yet. Click Save Project below to finish.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save Project' }))

    await waitFor(() => expect(updateHeroCaption).toHaveBeenCalledTimes(1))
    expect(updateHeroCaption).toHaveBeenCalledWith({
      slug: 'portfolio',
      image: { caption: 'Launch', captionZhHk: '發布', captionZhCn: '' }
    })
    expect(uploadHeroImage).not.toHaveBeenCalled()
    expect(deleteHeroImage).not.toHaveBeenCalled()
  })
})
