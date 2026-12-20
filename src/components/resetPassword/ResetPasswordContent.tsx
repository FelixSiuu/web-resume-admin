'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { LockOutlined } from '@ant-design/icons'
import { Button, Form, Input, Result, Spin } from 'antd'
import { useI18n } from '@/i18n/useI18n'
import { useResetPasswordMutation, useValidateResetTokenMutation } from '@/hooks/useUserHooks'

type ResetPasswordFormValues = {
  password: string
  confirmPassword: string
}

type ResetStatus = 'missing' | 'validating' | 'form' | 'invalid' | 'success' | 'error'

const ResetPasswordContent = () => {
  const { t, href, localizeKnown } = useI18n()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')?.trim() || ''
  const [form] = Form.useForm<ResetPasswordFormValues>()
  const { resetPassword, isPendingResetPassword } = useResetPasswordMutation()
  const { validateResetToken } = useValidateResetTokenMutation()
  const requestedTokenRef = useRef<string | null>(null)
  const [status, setStatus] = useState<ResetStatus>(token ? 'validating' : 'missing')
  const [resultMessage, setResultMessage] = useState('')

  useEffect(() => {
    if (!token) return

    if (requestedTokenRef.current === token) return
    requestedTokenRef.current = token

    const run = async () => {
      setStatus('validating')
      try {
        await validateResetToken({ token })
        setStatus('form')
      } catch (error) {
        const message = error instanceof Error ? localizeKnown(error.message) : t.auth.validateResetFailed
        setResultMessage(message)
        setStatus('invalid')
      }
    }

    void run()
  }, [token, validateResetToken, localizeKnown, t.auth.validateResetFailed])

  const onFinish = async (values: ResetPasswordFormValues) => {
    try {
      const responseMessage = await resetPassword({
        token,
        password: values.password
      })
      setResultMessage(responseMessage)
      setStatus('success')
    } catch (error) {
      const errorText = error instanceof Error ? localizeKnown(error.message) : t.auth.passwordResetTryAgain
      setResultMessage(errorText)
      setStatus('error')
    }
  }

  const loginLink = (
    <Link key="login" href={href('/login')}>
      <Button>{t.auth.backToLogin}</Button>
    </Link>
  )

  const requestLink = (
    <Link key="request" href={href('/forgot-password')}>
      <Button type="primary">{t.auth.requestNewLink}</Button>
    </Link>
  )

  if (!token || status === 'missing') {
    return (
      <Result
        status="warning"
        title={t.auth.missingResetToken}
        subTitle={t.auth.missingResetHint}
        extra={[requestLink, loginLink]}
      />
    )
  }

  if (status === 'validating') {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
        <Spin size="large" />
        <span>{t.auth.checkingResetLink}</span>
      </div>
    )
  }

  if (status === 'invalid') {
    return <Result status="error" title={resultMessage} extra={[requestLink, loginLink]} />
  }

  if (status === 'success') {
    return (
      <Result
        status="success"
        title={t.auth.passwordReset}
        subTitle={resultMessage || undefined}
        extra={
          <Link href={href('/login')}>
            <Button type="primary">{t.auth.backToLogin}</Button>
          </Link>
        }
      />
    )
  }

  if (status === 'error') {
    return (
      <Result
        status="error"
        title={t.auth.passwordResetFailed}
        subTitle={resultMessage}
        extra={[requestLink, loginLink]}
      />
    )
  }

  return (
    <Form
      form={form}
      name="reset-password"
      size="large"
      onFinish={onFinish}
      disabled={isPendingResetPassword}
      autoComplete="off"
      clearOnDestroy
    >
      <Form.Item
        name="password"
        rules={[
          { required: true, message: t.auth.newPasswordRequired },
          {
            pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,20}$/,
            message: t.auth.passwordRule
          }
        ]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder={t.auth.newPassword} allowClear autoComplete="new-password" />
      </Form.Item>

      <Form.Item
        name="confirmPassword"
        dependencies={['password']}
        rules={[
          { required: true, message: t.auth.confirmNewPasswordRequired },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) {
                return Promise.resolve()
              }
              return Promise.reject(new Error(t.auth.passwordsMismatch))
            }
          })
        ]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder={t.auth.confirmNewPassword} allowClear autoComplete="new-password" />
      </Form.Item>

      <Form.Item>
        <Button block type="primary" htmlType="submit" disabled={isPendingResetPassword}>
          {isPendingResetPassword ? t.common.submitting : t.auth.resetPassword}
        </Button>
        <Link href={href('/login')}>
          <Button type="link" htmlType="button">
            {t.auth.backToLogin}
          </Button>
        </Link>
      </Form.Item>
    </Form>
  )
}

export default ResetPasswordContent
