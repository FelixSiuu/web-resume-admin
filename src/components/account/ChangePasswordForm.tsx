'use client'

import { LockOutlined } from '@ant-design/icons'
import { Button, Form, Input, Typography, message } from 'antd'
import { useChangePasswordMutation } from '@/hooks/useAccountHooks'
import { useI18n } from '@/i18n/useI18n'

const { Title } = Typography

type MessageApi = ReturnType<typeof message.useMessage>[0]

type ChangePasswordFormValues = {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

type ChangePasswordFormProps = {
  messageApi: MessageApi
}

const ChangePasswordForm = ({ messageApi }: ChangePasswordFormProps) => {
  const { t, localizeKnown } = useI18n()
  const [form] = Form.useForm<ChangePasswordFormValues>()
  const { changePassword, isPendingChangePassword } = useChangePasswordMutation()

  const onFinish = async (values: ChangePasswordFormValues) => {
    try {
      await changePassword({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword
      })
    } catch (error) {
      const errorText = error instanceof Error ? localizeKnown(error.message) : t.account.updatePasswordFailed
      messageApi.error(errorText)
    }
  }

  return (
    <>
      <Title level={5}>{t.account.changePassword}</Title>
      <Form
        form={form}
        name="change-password"
        layout="vertical"
        onFinish={onFinish}
        disabled={isPendingChangePassword}
        autoComplete="off"
        style={{ maxWidth: 400 }}
      >
        <Form.Item name="oldPassword" label={t.account.currentPassword} rules={[{ required: true, message: t.account.currentPasswordRequired }]}>
          <Input.Password prefix={<LockOutlined />} placeholder={t.account.currentPassword} allowClear />
        </Form.Item>

        <Form.Item
          name="newPassword"
          label={t.account.newPassword}
          rules={[
            { required: true, message: t.account.newPasswordRequired },
            {
              pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,20}$/,
              message: t.account.passwordRule
            }
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder={t.account.passwordPlaceholder} allowClear />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label={t.account.confirmNewPassword}
          dependencies={['newPassword']}
          rules={[
            { required: true, message: t.account.confirmNewPasswordRequired },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('newPassword') === value) {
                  return Promise.resolve()
                }
                return Promise.reject(new Error(t.account.passwordsMismatch))
              }
            })
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder={t.account.confirmNewPassword} allowClear />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={isPendingChangePassword}>
            {t.account.updatePassword}
          </Button>
        </Form.Item>
      </Form>
    </>
  )
}

export default ChangePasswordForm
