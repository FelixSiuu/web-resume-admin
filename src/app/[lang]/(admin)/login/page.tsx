'use client'

import { useState } from 'react'
import { LoadingOutlined, LockOutlined, SafetyOutlined, UserOutlined } from '@ant-design/icons'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Checkbox, Flex, Form, Image, Input, message } from 'antd'
import { useCaptchaQuery, useLoginMutation } from '@/hooks/useUserHooks'
import { LoginDto } from '@/services/user.service'
import AuthShell from '@/components/authShell'
import RegisterForm from '@/components/registerForm'
import { useI18n } from '@/i18n/useI18n'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth.store'

const Login = () => {
  const [form] = Form.useForm()
  const router = useRouter()
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)
  const setXsrfToken = useAuthStore((state) => state.setXsrfToken)
  const { t, href, localizeKnown } = useI18n()
  const [messageApi, contextHolder] = message.useMessage()
  const { captchaImgUrl, isFetchingCaptcha, refreshCaptcha } = useCaptchaQuery()
  const { login, isPendingLogin } = useLoginMutation()

  const [open, setOpen] = useState(false)

  const onFinish = async (values: UserInput) => {
    messageApi.open({
      type: 'loading',
      content: t.common.submittingLoading,
      duration: 0
    })

    try {
      const postBody: LoginDto = {
        username: values.username,
        password: values.password,
        captcha: values.captcha,
        rememberMe: values.rememberMe
      }

      const data = await login(postBody)

      queryClient.clear()
      setUser({ username: data.username })
      setXsrfToken(data.xsrfToken)
      messageApi.destroy()

      router.push(href('/overview'))
    } catch (error) {
      messageApi.destroy()
      if (error instanceof Error) {
        messageApi.open({ type: 'error', content: localizeKnown(error.message) })
      } else {
        messageApi.open({ type: 'error', content: t.auth.loginFailed })
      }
      refreshCaptcha()
    } finally {
      form.setFieldValue('captcha', '')
    }
  }

  const handleOpen = () => setOpen(true)

  const handleCancel = () => setOpen(false)

  const handleRegisterSuccess = (values: { username: string; password: string }) => {
    form.setFieldValue('username', values.username)
    form.setFieldValue('password', values.password)
    handleCancel()
  }

  const handleRegisterError = (errorText: string) => messageApi.open({ type: 'error', content: errorText })

  return (
    <AuthShell>
      {contextHolder}

      <div className="w-full max-w-120 p-4">
        <Form form={form} name="login" initialValues={{ rememberMe: true }} size="large" onFinish={onFinish} disabled={isPendingLogin} clearOnDestroy>
          <Form.Item name="username" rules={[{ required: true, message: t.auth.usernameRequired }]}>
            <Input prefix={<UserOutlined />} placeholder={t.auth.username} allowClear />
          </Form.Item>

          <Form.Item name="password" rules={[{ required: true, message: t.auth.passwordRequired }]}>
            <Input.Password prefix={<LockOutlined />} type="password" placeholder={t.auth.password} allowClear />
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
            <Flex justify="space-between" align="center">
              <Form.Item name="rememberMe" valuePropName="checked" noStyle>
                <Checkbox>{t.auth.rememberMe}</Checkbox>
              </Form.Item>
              <Link href={href('/forgot-password')}>{t.auth.forgotPassword}</Link>
            </Flex>
          </Form.Item>

          <Form.Item>
            <Button block type="primary" htmlType="submit" disabled={isPendingLogin}>
              {isPendingLogin ? t.common.submitting : t.auth.logIn}
            </Button>
            {t.common.or}
            <Button type="link" htmlType="button" onClick={handleOpen}>
              {t.auth.registerNow}
            </Button>
          </Form.Item>
        </Form>
        <p className="mt-2 text-center">
          <Link href={href('/account-recovery')}>{t.auth.accountRecoveryEntry}</Link>
        </p>
      </div>

      <RegisterForm open={open} onCancel={handleCancel} handleRegisterSuccess={handleRegisterSuccess} handleRegisterError={handleRegisterError} />
    </AuthShell>
  )
}

export default Login
