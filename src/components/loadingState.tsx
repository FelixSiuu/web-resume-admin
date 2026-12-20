'use client'

import { Spin } from 'antd'
import { useI18n } from '@/i18n/useI18n'

export default function LoadingState() {
  const { t } = useI18n()

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
      <Spin size="large" />
      <span>{t.common.loading}</span>
    </div>
  )
}
