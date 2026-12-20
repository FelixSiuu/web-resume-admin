'use client'

import { useRegisterMutation } from '@/hooks/useUserHooks'
import { RegisterDto } from '@/services/user.service'
import { useI18n } from '@/i18n/useI18n'
import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons'
import { Form, Input, Modal } from 'antd'
import React from 'react'

interface RegisterFormProps {
  open: boolean
  onCancel: () => void
  handleRegisterSuccess: (values: Values) => void
  handleRegisterError: (errorText: string) => void
}

interface Values {
  username: string
  password: string
  email: string
}

const RegisterForm: React.FC<RegisterFormProps> = ({ open, onCancel, handleRegisterSuccess, handleRegisterError }) => {
  const { t, localizeKnown } = useI18n()
  const [form] = Form.useForm()
  const { isPendingRegister, register } = useRegisterMutation()

  const onFinish = async (values: Values) => {
    try {
      const postBody: RegisterDto = {
        username: values.username,
        password: values.password,
        email: values.email.trim()
      }

      await register(postBody)

      handleRegisterSuccess(values)
    } catch (error) {
      if (error instanceof Error) {
        handleRegisterError(localizeKnown(error.message))
      }
    }
  }

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      title={t.auth.registerTitle}
      destroyOnHidden
      okText={t.auth.create}
      okButtonProps={{ htmlType: 'submit' }}
      cancelText={t.common.cancel}
      confirmLoading={isPendingRegister}
      modalRender={(dom) => {
        return (
          <Form form={form} name="register" size="large" onFinish={onFinish} disabled={isPendingRegister} layout="vertical" autoComplete="off" clearOnDestroy>
            {dom}
          </Form>
        )
      }}
    >
      <Form.Item name="username" rules={[{ required: true, message: t.auth.usernameRequired }]}>
        <Input prefix={<UserOutlined />} placeholder={t.auth.username} allowClear />
      </Form.Item>

      <Form.Item
        name="email"
        rules={[
          { required: true, message: t.auth.emailRequired },
          { type: 'email', message: t.auth.emailInvalid }
        ]}
      >
        <Input prefix={<MailOutlined />} placeholder={t.auth.email} allowClear />
      </Form.Item>

      <Form.Item
        name="password"
        rules={[
          { required: true, message: t.auth.passwordRequired },
          {
            pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,20}$/,
            message: t.auth.passwordRule
          }
        ]}
      >
        <Input.Password prefix={<LockOutlined />} type="password" placeholder={t.auth.passwordPlaceholder} allowClear />
      </Form.Item>
    </Modal>
  )
}

export default RegisterForm
