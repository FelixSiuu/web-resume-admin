import api from './api'

export interface RecoveryUsernameDto {
  username: string
}

export interface RecoveryCodeDto {
  code: string
}

export interface PermanentDeleteDto {
  code: string
  permanentDeleteCode: string
}

const basePath = '/account/recovery'

export const recoveryService = {
  sendQueryToken: async (body: RecoveryUsernameDto): Promise<BaseVo<CoolDownVo>> => {
    return api.post(`${basePath}/query-token`, body)
  },
  queryDeletedAccount: async (body: RecoveryCodeDto): Promise<BaseVo<RecoveryQueryVo>> => {
    return api.post(`${basePath}/query`, body)
  },
  restore: async (body: RecoveryCodeDto): Promise<BaseVo<void>> => {
    return api.post(`${basePath}/restore`, body)
  },
  sendPermanentDeleteToken: async (body: RecoveryCodeDto): Promise<BaseVo<CoolDownVo>> => {
    return api.post(`${basePath}/permanent-delete-token`, body)
  },
  permanentlyDelete: async (body: PermanentDeleteDto): Promise<BaseVo<void>> => {
    return api.delete(`${basePath}/permanent-delete`, { data: body })
  }
}
