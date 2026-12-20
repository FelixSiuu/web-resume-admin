'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Result, Spin } from 'antd'
import { useI18n } from '@/i18n/useI18n'
import { useVerifyEmailMutation } from '@/hooks/useUserHooks'
import { useAuthStore } from '@/stores/auth.store'

type VerifyStatus = 'missing' | 'verifying' | 'success' | 'error'

const VerifyEmailContent = () => {
  const { t, href, localizeKnown } = useI18n()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')?.trim() || ''
  const queryClient = useQueryClient()
  const { verifyEmail } = useVerifyEmailMutation()
  const requestedTokenRef = useRef<string | null>(null)
  const [status, setStatus] = useState<VerifyStatus>(token ? 'verifying' : 'missing')
  const [errorMessage, setErrorMessage] = useState(t.auth.verificationFailedFallback)

  useEffect(() => {
    if (!token) return

    if (requestedTokenRef.current === token) return
    requestedTokenRef.current = token

    const run = async () => {
      setStatus('verifying')
      try {
        await verifyEmail({ token })
        // Refresh account email status when a session may already be present.
        if (useAuthStore.getState().user) {
          await queryClient.invalidateQueries({ queryKey: ['getAccountEmail'] })
        }
        setStatus('success')
      } catch (error) {
        const message = error instanceof Error ? localizeKnown(error.message) : t.auth.verificationFailedFallback
        setErrorMessage(message)
        setStatus('error')
      }
    }

    void run()
  }, [token, verifyEmail, queryClient, localizeKnown, t.auth.verificationFailedFallback])

  if (status === 'missing') {
    return (
      <Result
        status="warning"
        title={t.auth.missingVerificationToken}
        subTitle={t.auth.missingVerificationHint}
        extra={
          <Link href={href('/login')}>
            <Button type="primary">{t.auth.backToLogin}</Button>
          </Link>
        }
      />
    )
  }

  if (status === 'verifying') {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
        <Spin size="large" />
        <span>{t.auth.verifyingEmail}</span>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <Result
        status="success"
        title={t.auth.emailVerified}
        subTitle={t.auth.emailVerifiedHint}
        extra={
          <Link href={href('/overview/account')}>
            <Button type="primary">{t.auth.goToAccount}</Button>
          </Link>
        }
      />
    )
  }

  return (
    <Result
      status="error"
      title={t.auth.verificationFailed}
      subTitle={errorMessage}
      extra={
        <Link href={href('/login')}>
          <Button type="primary">{t.auth.backToLogin}</Button>
        </Link>
      }
    />
  )
}

export default VerifyEmailContent
