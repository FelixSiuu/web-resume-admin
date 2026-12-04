import { ChangePasswordDto, DeleteAccountDto, EmailDto, EmailVo, accountService } from '@/services/account.service'
import { handleUnauthorized } from '@/services/api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

const accountEmailQueryKey = ['getAccountEmail'] as const

export function useChangePasswordMutation() {
  const { mutateAsync: changePassword, isPending: isPendingChangePassword } = useMutation({
    mutationFn: async (postBody: ChangePasswordDto) => {
      const { isSuccess, message } = await accountService.changePassword(postBody)
      if (!isSuccess) throw new Error(message)
      handleUnauthorized()
    }
  })

  return {
    changePassword,
    isPendingChangePassword
  }
}

export function useRequestDeleteTokenMutation() {
  const { mutateAsync: requestDeleteToken, isPending: isPendingRequestDeleteToken } = useMutation({
    mutationFn: async (): Promise<BaseVo<CoolDownVo>> => {
      return accountService.requestDeleteToken()
    }
  })

  return {
    requestDeleteToken,
    isPendingRequestDeleteToken
  }
}

export function useDeleteAccountMutation() {
  const { mutateAsync: deleteAccount, isPending: isPendingDeleteAccount } = useMutation({
    mutationFn: async (body: DeleteAccountDto) => {
      const { isSuccess, message } = await accountService.deleteAccount(body)
      if (!isSuccess) throw new Error(message)
      handleUnauthorized()
    }
  })

  return {
    deleteAccount,
    isPendingDeleteAccount
  }
}

export function useEmailQuery(enabled = true) {
  const {
    data,
    isLoading: isLoadingEmail,
    error: emailError
  } = useQuery<EmailVo>({
    queryKey: accountEmailQueryKey,
    enabled,
    queryFn: async () => {
      const { isSuccess, message, data } = await accountService.getEmail()
      if (!isSuccess || !data) throw new Error(message)
      return data
    }
  })

  return {
    emailStatus: data,
    isLoadingEmail,
    emailError
  }
}

export function useUpdateEmailMutation() {
  const queryClient = useQueryClient()
  const { mutateAsync: updateEmail, isPending: isPendingUpdateEmail } = useMutation({
    mutationFn: async (postBody: EmailDto): Promise<EmailVo> => {
      const { isSuccess, message, data } = await accountService.updateEmail(postBody)
      if (!isSuccess || !data) throw new Error(message)
      return data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(accountEmailQueryKey, data)
    }
  })

  return {
    updateEmail,
    isPendingUpdateEmail
  }
}
