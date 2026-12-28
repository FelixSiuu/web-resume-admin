// 1. 成功的結構：isSuccess 必為 true，data 必有值
declare interface SuccessVo<T> {
  isSuccess: true
  code: 'OK'
  message: string
  data: T
}

// 2. 失敗的結構：isSuccess 必為 false，data 可能是 T 或 null
declare interface FailVo<T = null> {
  isSuccess: false
  code: string // 錯誤代碼
  message: string
  data: T | null
}

// 3. 統一的 BaseVo：對應後端的 BaseVo<T>
// isSuccess 為 true 時 data 是 T；為 false 時 data 可能是 T 或 null
declare type BaseVo<T> = SuccessVo<T> | FailVo<T>

declare interface About {
  id: number
  paragraph: string
  paragraphZhHk: string | null
  paragraphZhCn: string | null
  createTime: string
  updateTime: string
}

declare interface CoreSkill {
  id: number
  summary: string
  summaryZhHk: string | null
  summaryZhCn: string | null
  details: string
  detailsZhHk: string | null
  detailsZhCn: string | null
  createTime: string
  updateTime: string
}

declare interface KeyResponsibility {
  id: number
  workingId: number
  title: string | null
  titleZhHk: string | null
  titleZhCn: string | null
  responsibility: string
  responsibilityZhHk: string | null
  responsibilityZhCn: string | null
}

declare interface WorkingExperience {
  id: number
  startDate: string
  endDate: string | null
  jobTitle: string
  jobTitleZhHk: string | null
  jobTitleZhCn: string | null
  company: string
  companyZhHk: string | null
  companyZhCn: string | null
  location: string
  locationZhHk: string | null
  locationZhCn: string | null
  createTime: string
  updateTime: string
  keyResponsibilities: Array<KeyResponsibility>
}

declare interface Education {
  id: number
  startDate: string
  endDate: string | null
  institution: string
  institutionZhHk: string | null
  institutionZhCn: string | null
  degree: string | null
  degreeZhHk: string | null
  degreeZhCn: string | null
  major: string
  majorZhHk: string | null
  majorZhCn: string | null
  location: string
  locationZhHk: string | null
  locationZhCn: string | null
}

declare interface LoginVo {
  username: string
  /** Same value as API-domain XSRF_TOKEN cookie; returned because cross-origin JS cannot read that cookie. */
  xsrfToken: string
}

/** Full image URL from GET /myInfo/avatar. Avatars are stored on Aliyun OSS. */
declare interface AvatarVo {
  url: string
}

/**
 * Cooldown seconds (`cd`) from POST /auth/forgot-password and GET /auth/delete-token.
 * `email` is optional. GET /auth/delete-token sets it to a backend-masked address after a
 * successful send, and to null when the send fails. It is omitted for forgot-password.
 */
declare interface CoolDownVo {
  cd: number
  email?: string | null
}

/** Deleted-account details from POST /account/recovery/query. Timestamps are UTC with a trailing Z. */
declare interface RecoveryQueryVo {
  username: string
  deletedAt: string
  permanentlyDeleteTime: string
  expiresInSeconds: number
}

declare type SocialLinkPlatform = 'github' | 'linkedin'

declare interface SocialLinks {
  github?: string
  linkedin?: string
}

declare interface PublicMap {
  [key: string]: boolean
}

declare interface Contact {
  displayName: string | null
  title: string | null
  titleZhHk: string | null
  titleZhCn: string | null
  email: string
  phone: string | null
  address: string | null
  addressZhHk: string | null
  addressZhCn: string | null
  socialLinks: SocialLinks | null
  publicMap: PublicMap | null
  createTime: string | null
  updateTime: string | null
}

/** Hero image on project list and detail. The whole object is null when the project has no cover. */
declare interface ProjectImageVo {
  url: string
  caption: string | null
  captionZhHk: string | null
  captionZhCn: string | null
}

declare interface Project {
  slug: string
  sortOrder: number
  name: string
  nameZhHk: string | null
  nameZhCn: string | null
  value: string
  valueZhHk: string | null
  valueZhCn: string | null
  summary: string
  summaryZhHk: string | null
  summaryZhCn: string | null
  stacks: string[]
  featured: boolean
  createTime: string
  updateTime: string
  /** Missing or null means there is no cover. OpenAPI does not mark this reference required. */
  heroImage?: ProjectImageVo | null
}

declare interface ProjectDetail extends Project {
  role?: string | null
  roleZhHk: string | null
  roleZhCn: string | null
  duration?: string | null
  durationZhHk: string | null
  durationZhCn: string | null
  challenge?: string | null
  challengeZhHk: string | null
  challengeZhCn: string | null
  solution?: string | null
  solutionZhHk: string | null
  solutionZhCn: string | null
  impact?: string | null
  impactZhHk: string | null
  impactZhCn: string | null
  liveUrl?: string | null
  repoUrl?: string | null
}
