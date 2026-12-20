'use client'

import { Card, Divider, Typography, message } from 'antd'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'
import { useAuthStore } from '@/stores/auth.store'
import BindEmailForm from './BindEmailForm'
import ChangePasswordForm from './ChangePasswordForm'
import DeleteAccountSection from './DeleteAccountSection'

const { Text } = Typography

const AccountCard = () => {
  const { t } = useI18n()
  const { user } = useAuthStore()
  const [messageApi, contextHolder] = message.useMessage()

  return (
    <>
      {contextHolder}
      <Card>
        {user?.username && (
          <Text type="secondary" className="mb-4 block">
            {fill(t.account.username, { name: user.username })}
          </Text>
        )}

        <BindEmailForm messageApi={messageApi} />

        <Divider />

        <ChangePasswordForm messageApi={messageApi} />

        <Divider />

        <DeleteAccountSection />
      </Card>
    </>
  )
}

export default AccountCard
