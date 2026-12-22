import api from './api'

export const PUBLIC_MESSAGE_USERNAME = 'felix'

export interface ContactMessageDto {
  name: string
  email: string
  subject?: string
  message: string
  website?: string
}

export const messageService = {
  postMessage: async (postBody: ContactMessageDto): Promise<BaseVo<CoolDownVo>> => {
    return api.post(`/public/${PUBLIC_MESSAGE_USERNAME}/messages`, postBody)
  }
}
