import {
  PermanentDeleteDto,
  RecoveryCodeDto,
  RecoveryUsernameDto,
  recoveryService
} from '@/services/recovery.service'
import { useMutation } from '@tanstack/react-query'

export function useSendQueryTokenMutation() {
  const { mutateAsync: sendQueryToken, isPending: isPendingSendQueryToken } = useMutation({
    mutationFn: async (body: RecoveryUsernameDto): Promise<BaseVo<CoolDownVo>> => {
      return recoveryService.sendQueryToken(body)
    }
  })

  return {
    sendQueryToken,
    isPendingSendQueryToken
  }
}

export function useQueryDeletedAccountMutation() {
  const { mutateAsync: queryDeletedAccount, isPending: isPendingQueryDeletedAccount } = useMutation({
    mutationFn: async (body: RecoveryCodeDto): Promise<BaseVo<RecoveryQueryVo>> => {
      return recoveryService.queryDeletedAccount(body)
    }
  })

  return {
    queryDeletedAccount,
    isPendingQueryDeletedAccount
  }
}

export function useRestoreAccountMutation() {
  const { mutateAsync: restoreAccount, isPending: isPendingRestoreAccount } = useMutation({
    mutationFn: async (body: RecoveryCodeDto): Promise<BaseVo<void>> => {
      return recoveryService.restore(body)
    }
  })

  return {
    restoreAccount,
    isPendingRestoreAccount
  }
}

export function useSendPermanentDeleteTokenMutation() {
  const { mutateAsync: sendPermanentDeleteToken, isPending: isPendingSendPermanentDeleteToken } = useMutation({
    mutationFn: async (body: RecoveryCodeDto): Promise<BaseVo<CoolDownVo>> => {
      return recoveryService.sendPermanentDeleteToken(body)
    }
  })

  return {
    sendPermanentDeleteToken,
    isPendingSendPermanentDeleteToken
  }
}

export function usePermanentDeleteAccountMutation() {
  const { mutateAsync: permanentlyDeleteAccount, isPending: isPendingPermanentDeleteAccount } = useMutation({
    mutationFn: async (body: PermanentDeleteDto): Promise<BaseVo<void>> => {
      return recoveryService.permanentlyDelete(body)
    }
  })

  return {
    permanentlyDeleteAccount,
    isPendingPermanentDeleteAccount
  }
}
