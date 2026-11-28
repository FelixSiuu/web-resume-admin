import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { avatarService } from '@/services/myInfo.service'

const avatarPreviewFromBody = (body: BaseVo<AvatarVo>): string | null => {
  if (!body.isSuccess || body.data == null) return null
  const url = body.data.url.trim()
  return url.length > 0 ? url : null
}

export default function useAvatarHooks() {
  const queryClient = useQueryClient()

  /**
   * 獲取頭像預覽（BaseVo<AvatarVo> 的 data.url）
   */
  const {
    data: avatarPreview = null,
    isLoading: isAvatarLoading,
    refetch: refetchAvatar
  } = useQuery<string | null>({
    queryKey: ['getAvatar'],
    queryFn: async () => {
      try {
        const body = await avatarService.getAvatar()
        return avatarPreviewFromBody(body)
      } catch {
        return null
      }
    }
  })

  /**
   * 上傳頭像
   */
  const { mutateAsync: uploadAvatar, isPending: isUploadingAvatar } = useMutation({
    mutationFn: async (file: File) => {
      const { isSuccess, message } = await avatarService.uploadAvatar(file)
      if (!isSuccess) throw new Error(message)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['getAvatar'] })
    }
  })

  /**
   * 移除頭像
   */
  const { mutateAsync: removeAvatar, isPending: isRemovingAvatar } = useMutation({
    mutationFn: async () => {
      const { isSuccess, message } = await avatarService.deleteAvatar()
      if (!isSuccess) throw new Error(message)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['getAvatar'] })
    }
  })

  return {
    avatarPreview,
    isAvatarLoading,
    refetchAvatar,
    uploadAvatar,
    isUploadingAvatar,
    removeAvatar,
    isRemovingAvatar
  }
}
