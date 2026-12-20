'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LoadingOutlined, MailOutlined, SafetyOutlined } from '@ant-design/icons'
import { Button, Flex, Form, Image, Input, Result, message } from 'antd'
import AuthShell from '@/components/authShell'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'
import { useCaptchaQuery, useForgotPasswordMutation } from '@/hooks/useUserHooks'

type ForgotPasswordFormValues = {
  email: string
  captcha: string
}

const trimValue = (value: unknown) => (typeof value === 'string' ? value.trim() : value)

const ForgotPassword = () => {
  const { t, href, localizeKnown } = useI18n()
  const [form] = Form.useForm<ForgotPasswordFormValues>()
  const [messageApi, contextHolder] = message.useMessage()
  const { captchaImgUrl, isFetchingCaptcha, refreshCaptcha } = useCaptchaQuery()
  const { forgotPassword, isPendingForgotPassword } = useForgotPasswordMutation()
  const [submittedEmail, setSubmittedEmail] = useState('')
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined

    const timer = window.setTimeout(() => {
      setCooldownSeconds((current) => (current > 0 ? current - 1 : 0))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [cooldownSeconds])

  useEffect(() => {
    if (successMessage !== null || !submittedEmail) return
    form.setFieldValue('email', submittedEmail)
    form.setFieldValue('captcha', '')
  }, [form, submittedEmail, successMessage])

  const startCooldown = (cd: number) => {
    if (cd > 0) setCooldownSeconds(cd)
  }

  const onFinish = async (values: ForgotPasswordFormValues) => {
    const email = values.email.trim()

    messageApi.open({
      type: 'loading',
      content: t.common.submittingLoading,
      duration: 0
    })

    try {
      const result = await forgotPassword({
        email,
        captcha: values.captcha
      })
      messageApi.destroy()

      if (!result.isSuccess) {
        messageApi.error(localizeKnown(result.message))
        refreshCaptcha()
        form.setFieldValue('captcha', '')
        if (result.data) startCooldown(result.data.cd)
        return
      }

      startCooldown(result.data.cd)
      setSubmittedEmail(email)
      setSuccessMessage(result.message)
    } catch (error) {
      messageApi.destroy()
      const errorText = error instanceof Error ? localizeKnown(error.message) : t.auth.sendResetFailed
      messageApi.error(errorText)
      refreshCaptcha()
      form.setFieldValue('captcha', '')
    }
  }

  // The API requires a new captcha, so resend only returns to the form.
  const handleResend = () => {
    form.setFieldValue('email', submittedEmail)
    form.setFieldValue('captcha', '')
    setSuccessMessage(null)
    refreshCaptcha()
  }

  const cooldownLabel = (seconds: number, idleLabel: string) => (seconds > 0 ? fill(t.auth.resendIn, { seconds }) : idleLabel)
  const submitLabel = isPendingForgotPassword ? t.common.submitting : cooldownLabel(cooldownSeconds, t.auth.sendResetLink)

  return (
    <AuthShell>
      {contextHolder}

      <div className="w-full max-w-120 p-4">
        {successMessage !== null ? (
          <Result
            status="success"
            title={t.auth.checkEmail}
            subTitle={successMessage}
            extra={[
              <Button key="resend" type="primary" htmlType="button" disabled={cooldownSeconds > 0} onClick={handleResend}>
                {cooldownLabel(cooldownSeconds, t.auth.resend)}
              </Button>,
              <Link key="login" href={href('/login')}>
                <Button htmlType="button">{t.auth.backToLogin}</Button>
              </Link>
            ]}
          />
        ) : (
          <Form
            form={form}
            name="forgot-password"
            size="large"
            onFinish={onFinish}
            disabled={isPendingForgotPassword}
            initialValues={{ email: submittedEmail }}
            autoComplete="off"
            clearOnDestroy
          >
            <Form.Item
              name="email"
              rules={[
                { required: true, whitespace: true, message: t.auth.emailRequired, transform: trimValue },
                { type: 'email', message: t.auth.emailInvalid, transform: trimValue }
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder={t.auth.email} allowClear autoComplete="email" />
            </Form.Item>

            <Form.Item name="captcha" rules={[{ required: true, message: t.auth.captchaRequired }]}>
              <Input prefix={<SafetyOutlined />} placeholder={t.auth.captcha} allowClear />
            </Form.Item>

            <Form.Item>
              <Flex justify="space-between" align="center">
                <Image src={captchaImgUrl} width={160} height={40} alt="captcha" placeholder={<LoadingOutlined />} />

                <Button htmlType="button" onClick={refreshCaptcha} disabled={isFetchingCaptcha}>
                  {t.auth.refreshCaptcha}
                </Button>
              </Flex>
            </Form.Item>

            <Form.Item>
              <Button block type="primary" htmlType="submit" disabled={isPendingForgotPassword || cooldownSeconds > 0}>
                {submitLabel}
              </Button>
              <Link href={href('/login')}>
                <Button type="link" htmlType="button">
                  {t.auth.backToLogin}
                </Button>
              </Link>
            </Form.Item>
          </Form>
        )}
      </div>
    </AuthShell>
  )
}

export default ForgotPassword
