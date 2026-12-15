import axios from 'axios'
import { validateCoverUploadFile } from '@/utils/projectCover'
import api from './api'

/** Shared client timeout is 10s. Cover upload also waits for Tinify and OSS, so this POST waits longer. */
export const HERO_IMAGE_UPLOAD_TIMEOUT_MS = 60_000
export const HERO_IMAGE_UPLOAD_TIMEOUT_ERROR = 'The cover upload timed out before the server responded. Try again.'

const isUploadTimeout = (error: unknown) => axios.isAxiosError(error) && error.code === 'ECONNABORTED'

const basePath = '/myInfo'
export interface aboutDto {
  paragraph: About['paragraph']
  paragraphZhHk: About['paragraphZhHk']
  paragraphZhCn: About['paragraphZhCn']
}
export const aboutService = {
  getAboutMe: async (): Promise<BaseVo<About[]>> => {
    const url = `${basePath}/about`
    return api.get(url)
  },
  editAboutMe: async (id: number, postBody: aboutDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/about/${id}`
    return api.put(url, postBody)
  },
  deleteAboutMe: async (id: number): Promise<BaseVo<void>> => {
    const url = `${basePath}/about/${id}`
    return api.delete(url)
  },
  addAboutMe: async (postBody: aboutDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/about`
    return api.post(url, postBody)
  }
}
export interface skillDto {
  summary: CoreSkill['summary']
  summaryZhHk: CoreSkill['summaryZhHk']
  summaryZhCn: CoreSkill['summaryZhCn']
  details: CoreSkill['details']
  detailsZhHk: CoreSkill['detailsZhHk']
  detailsZhCn: CoreSkill['detailsZhCn']
}
export const coreSkillsService = {
  getCoreSkills: async (): Promise<BaseVo<CoreSkill[]>> => {
    const url = `${basePath}/coreSkills`
    return api.get(url)
  },
  editCoreSkill: async (id: number, postBody: skillDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/coreSkills/${id}`
    return api.put(url, postBody)
  },
  deleteCoreSkill: async (id: number): Promise<BaseVo<void>> => {
    const url = `${basePath}/coreSkills/${id}`
    return api.delete(url)
  },
  addCoreSkill: async (postBody: skillDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/coreSkills`
    return api.post(url, postBody)
  }
}

export type WorkingExpDto = Omit<WorkingExperience, 'id' | 'createTime' | 'updateTime'>
export const workingExpService = {
  getWorkingExp: async (): Promise<BaseVo<WorkingExperience[]>> => {
    const url = `${basePath}/workingExperiences`
    return api.get(url)
  },
  editWorkingExp: async (id: number, postBody: WorkingExpDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/workingExperiences/${id}`
    return api.post(url, postBody)
  },
  deleteWorkingExp: async (id: number): Promise<BaseVo<void>> => {
    const url = `${basePath}/workingExperiences/${id}`
    return api.delete(url)
  },
  addWorkingExp: async (postBody: WorkingExpDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/workingExperiences`
    return api.post(url, postBody)
  }
}

export type EduDto = Omit<Education, 'id'>
export const educationService = {
  getEducation: async (): Promise<BaseVo<Education[]>> => {
    const url = `${basePath}/education`
    return api.get(url)
  },
  editEducation: async (id: number, postBody: EduDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/education/${id}`
    return api.post(url, postBody)
  },
  deleteEducation: async (id: number): Promise<BaseVo<void>> => {
    const url = `${basePath}/education/${id}`
    return api.delete(url)
  },
  addEducation: async (postBody: EduDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/education`
    return api.post(url, postBody)
  }
}

export type ContactDto = Omit<Contact, 'createTime' | 'updateTime'>
export const contactService = {
  getContact: async (): Promise<BaseVo<Contact>> => {
    const url = `${basePath}/contact`
    return api.get(url)
  },
  updateContact: async (postBody: ContactDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/contact`
    return api.post(url, postBody)
  }
}

export const avatarService = {
  getAvatar: async (): Promise<BaseVo<AvatarVo>> => {
    const url = `${basePath}/avatar`
    return api.get(url)
  },
  uploadAvatar: async (file: File): Promise<BaseVo<void>> => {
    const url = `${basePath}/avatar`
    const formData = new FormData()
    formData.append('avatar', file)
    return api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },
  deleteAvatar: async (): Promise<BaseVo<void>> => {
    const url = `${basePath}/avatar`
    return api.delete(url)
  }
}

export type ProjectDto = Omit<ProjectDetail, 'sortOrder' | 'stacks' | 'createTime' | 'updateTime' | 'heroImage'> & {
  stacks: Array<{
    stackName: string
  }>
}
export type ProjectImageDto = {
  caption: string | null
  captionZhHk: string | null
  captionZhCn: string | null
}

const normalizeProjectImage = (image?: ProjectImageDto | null): ProjectImageDto | null => {
  if (!image) return null
  const caption = image.caption?.trim() || null
  const captionZhHk = image.captionZhHk?.trim() || null
  const captionZhCn = image.captionZhCn?.trim() || null
  if (!caption && !captionZhHk && !captionZhCn) return null
  return { caption, captionZhHk, captionZhCn }
}
export type ReorderProjectsDto = {
  slugs: string[]
}
export const projectService = {
  getProjectList: async (): Promise<BaseVo<Project[]>> => {
    const url = `${basePath}/projects`
    return api.get(url)
  },
  getProjectDetail: async (slug: string): Promise<BaseVo<ProjectDetail>> => {
    const url = `${basePath}/projects/${slug}`
    return api.get(url)
  },
  addProject: async (postBody: ProjectDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/projects`
    return api.post(url, postBody)
  },
  editProject: async (slug: string, postBody: ProjectDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/projects/${slug}`
    return api.put(url, postBody)
  },
  deleteProject: async (slug: string): Promise<BaseVo<void>> => {
    const url = `${basePath}/projects/${slug}`
    return api.delete(url)
  },
  reorderProjects: async (postBody: ReorderProjectsDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/projects/reorder`
    return api.put(url, postBody)
  },
  uploadHeroImage: async (slug: string, file: File, image?: ProjectImageDto | null): Promise<BaseVo<void>> => {
    const { isValid, errorMessage } = validateCoverUploadFile(file)
    if (!isValid) throw new Error(errorMessage || 'This cover cannot be uploaded.')

    const url = `${basePath}/projects/hero-image/${slug}`
    const formData = new FormData()
    formData.append('file', file)
    const projectImageDto = normalizeProjectImage(image)
    if (projectImageDto) {
      formData.append('projectImageDto', new Blob([JSON.stringify(projectImageDto)], { type: 'application/json' }))
    }
    // Clear the instance's application/json default without setting multipart/form-data,
    // so the browser can add the multipart boundary. Override the shared 10s timeout for this POST only.
    try {
      return await api.post(url, formData, {
        timeout: HERO_IMAGE_UPLOAD_TIMEOUT_MS,
        headers: {
          'Content-Type': false
        }
      })
    } catch (error) {
      if (isUploadTimeout(error)) throw new Error(HERO_IMAGE_UPLOAD_TIMEOUT_ERROR)
      throw error
    }
  },
  deleteHeroImage: async (slug: string): Promise<BaseVo<void>> => {
    const url = `${basePath}/projects/hero-image/${slug}`
    return api.delete(url)
  },
  updateHeroCaption: async (slug: string, image: ProjectImageDto): Promise<BaseVo<void>> => {
    const url = `${basePath}/projects/hero-image/${slug}/caption`
    return api.put(url, image)
  }
}
