'use client'

import React, { useState } from 'react'
import { Button, Layout, theme } from 'antd'
import { InfoCircleOutlined, LogoutOutlined } from '@ant-design/icons'
import { useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import LanguageSwitch from '@/components/languageSwitch'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'
import { clearAuthSession } from '@/services/auth-session'
import { useAuthStore } from '@/stores/auth.store'
import { userService } from '@/services/user.service'

const { Header } = Layout

type MyHeaderProps = {
  /** Logged-in pages show the greeting and logout. Auth pages pass false and keep only the language switch. */
  showAccountActions?: boolean
}

const MyHeader = ({ showAccountActions = true }: MyHeaderProps) => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, href } = useI18n()
  const {
    token: { colorBgContainer }
  } = theme.useToken()
  const user = useAuthStore((state) => state.user)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      const { isSuccess, message } = await userService.logout()
      if (!isSuccess) throw new Error(message)
    } catch {
      // Still clear local state; backend cookie clear is best-effort.
    } finally {
      queryClient.clear()
      clearAuthSession()
      setIsLoggingOut(false)
      router.push(href('/login'))
    }
  }

  return (
    <Header style={{ background: colorBgContainer }} className="flex justify-end items-center">
      {showAccountActions && user?.username && (
        <Link href={href('/overview/account')} className="mr-4">
          {fill(t.header.hi, { name: user.username })}
        </Link>
      )}
      <Link href={href('/about-this-site')} className="mr-2 inline-flex items-center gap-1">
        <InfoCircleOutlined />
        {t.header.aboutThisSite}
      </Link>
      <LanguageSwitch />
      {showAccountActions && (
        <Button type="link" danger icon={<LogoutOutlined />} loading={isLoggingOut} onClick={() => void handleLogout()}>
          {t.header.logout}
        </Button>
      )}
    </Header>
  )
}

export default MyHeader
