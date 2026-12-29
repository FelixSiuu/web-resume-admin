'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SafetyOutlined, UserOutlined } from '@ant-design/icons'
import { Button, Form, Input, Result, Typography, message } from 'antd'
import AuthShell from '@/components/authShell'
import {
  usePermanentDeleteAccountMutation,
  useQueryDeletedAccountMutation,
  useRestoreAccountMutation,
  useSendPermanentDeleteTokenMutation,
  useSendQueryTokenMutation
} from '@/hooks/useRecoveryHooks'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'
import { utils } from '@/utils'

const { Paragraph, Text, Title } = Typography

type UsernameFormValues = {
  username: string
}

type QueryFormValues = {
  code: string
}

type QueriedAccount = RecoveryQueryVo & {
  queryCode: string
}

type CompletedAction = 'restore' | 'permanent-delete'

const trimValue = (value: unknown) => (typeof value === 'string' ? value.trim() : value)

const cooldownSecondsFrom = (data: CoolDownVo | null | undefined): number | undefined => {
  if (!data || typeof data.cd !== 'number' || !Number.isFinite(data.cd)) return undefined
  return data.cd > 0 ? data.cd : 0
}

const formatMmSs = (totalSeconds: number) => {
  const wholeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(wholeSeconds / 60)
  const seconds = wholeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const AccountRecoveryPage = () => {
  const { t, href, localizeKnown } = useI18n()
  const [usernameForm] = Form.useForm<UsernameFormValues>()
  const [queryForm] = Form.useForm<QueryFormValues>()
  const [messageApi, contextHolder] = message.useMessage()
  const { sendQueryToken, isPendingSendQueryToken } = useSendQueryTokenMutation()
  const { queryDeletedAccount, isPendingQueryDeletedAccount } = useQueryDeletedAccountMutation()
  const { restoreAccount, isPendingRestoreAccount } = useRestoreAccountMutation()
  const { sendPermanentDeleteToken, isPendingSendPermanentDeleteToken } = useSendPermanentDeleteTokenMutation()
  const { permanentlyDeleteAccount, isPendingPermanentDeleteAccount } = usePermanentDeleteAccountMutation()

  const [querySendMessage, setQuerySendMessage] = useState<string | null>(null)
  const [permanentDeleteSendMessage, setPermanentDeleteSendMessage] = useState<string | null>(null)
  const [permanentDeleteCodeReady, setPermanentDeleteCodeReady] = useState(false)
  const [permanentDeleteCode, setPermanentDeleteCode] = useState('')
  const [permanentDeleteCodeError, setPermanentDeleteCodeError] = useState<string | null>(null)
  const [queryCooldownSeconds, setQueryCooldownSeconds] = useState(0)
  const [permanentDeleteCooldownSeconds, setPermanentDeleteCooldownSeconds] = useState(0)
  const [queriedAccount, setQueriedAccount] = useState<QueriedAccount | null>(null)
  const [validitySeconds, setValiditySeconds] = useState(0)
  const [completedAction, setCompletedAction] = useState<CompletedAction | null>(null)

  const pageExpired = queriedAccount !== null && validitySeconds <= 0
  const canOperate = queriedAccount !== null && validitySeconds > 0 && completedAction === null
  const showQueryLookup = !canOperate
  const busy =
    isPendingSendQueryToken ||
    isPendingQueryDeletedAccount ||
    isPendingRestoreAccount ||
    isPendingSendPermanentDeleteToken ||
    isPendingPermanentDeleteAccount

  useEffect(() => {
    if (queryCooldownSeconds <= 0) return undefined

    const timer = window.setTimeout(() => {
      setQueryCooldownSeconds((current) => (current > 0 ? current - 1 : 0))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [queryCooldownSeconds])

  useEffect(() => {
    if (permanentDeleteCooldownSeconds <= 0) return undefined

    const timer = window.setTimeout(() => {
      setPermanentDeleteCooldownSeconds((current) => (current > 0 ? current - 1 : 0))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [permanentDeleteCooldownSeconds])

  useEffect(() => {
    if (!queriedAccount || validitySeconds <= 0 || completedAction !== null) return undefined

    const timer = window.setTimeout(() => {
      setValiditySeconds((current) => (current > 0 ? current - 1 : 0))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [queriedAccount, validitySeconds, completedAction])

  const applyCooldown = (data: CoolDownVo | null | undefined, setSeconds: (seconds: number) => void) => {
    const seconds = cooldownSecondsFrom(data)
    if (seconds === undefined) return
    setSeconds(seconds)
  }

  const showRequestError = (error: unknown, fallback: string) => {
    const errorText = error instanceof Error ? localizeKnown(error.message) : fallback
    messageApi.error(errorText)
  }

  const onSendQueryCode = async (values: UsernameFormValues) => {
    const username = values.username.trim()

    messageApi.open({
      type: 'loading',
      content: t.common.submittingLoading,
      duration: 0
    })

    try {
      const result = await sendQueryToken({ username })
      messageApi.destroy()

      if (!result.isSuccess) {
        messageApi.error(localizeKnown(result.message))
        applyCooldown(result.data, setQueryCooldownSeconds)
        return
      }

      applyCooldown(result.data, setQueryCooldownSeconds)
      setQuerySendMessage(result.message)
    } catch (error) {
      messageApi.destroy()
      showRequestError(error, t.recovery.sendQueryFailed)
    }
  }

  const onQueryAccount = async (values: QueryFormValues) => {
    const code = values.code.trim()

    messageApi.open({
      type: 'loading',
      content: t.common.submittingLoading,
      duration: 0
    })

    try {
      const result = await queryDeletedAccount({ code })
      messageApi.destroy()

      if (!result.isSuccess || !result.data) {
        messageApi.error(localizeKnown(result.message))
        return
      }

      const expiresInSeconds =
        typeof result.data.expiresInSeconds === 'number' && Number.isFinite(result.data.expiresInSeconds)
          ? Math.max(0, result.data.expiresInSeconds)
          : 0

      setQueriedAccount({ ...result.data, queryCode: code })
      setValiditySeconds(expiresInSeconds)
      setPermanentDeleteSendMessage(null)
      setPermanentDeleteCooldownSeconds(0)
      setPermanentDeleteCodeReady(false)
      setPermanentDeleteCode('')
      setPermanentDeleteCodeError(null)
    } catch (error) {
      messageApi.destroy()
      showRequestError(error, t.recovery.queryFailed)
    }
  }

  const onRestore = async () => {
    if (!queriedAccount || !canOperate) return

    messageApi.open({
      type: 'loading',
      content: t.common.submittingLoading,
      duration: 0
    })

    try {
      const result = await restoreAccount({ code: queriedAccount.queryCode })
      messageApi.destroy()

      if (!result.isSuccess) {
        messageApi.error(localizeKnown(result.message))
        return
      }

      setCompletedAction('restore')
    } catch (error) {
      messageApi.destroy()
      showRequestError(error, t.recovery.restoreFailed)
    }
  }

  const onSendPermanentDeleteCode = async () => {
    if (!queriedAccount || !canOperate) return

    messageApi.open({
      type: 'loading',
      content: t.common.submittingLoading,
      duration: 0
    })

    try {
      const result = await sendPermanentDeleteToken({ code: queriedAccount.queryCode })
      messageApi.destroy()

      if (!result.isSuccess) {
        messageApi.error(localizeKnown(result.message))
        applyCooldown(result.data, setPermanentDeleteCooldownSeconds)
        if (cooldownSecondsFrom(result.data) !== undefined) setPermanentDeleteCodeReady(true)
        return
      }

      applyCooldown(result.data, setPermanentDeleteCooldownSeconds)
      setPermanentDeleteSendMessage(result.message)
      setPermanentDeleteCodeReady(true)
    } catch (error) {
      messageApi.destroy()
      showRequestError(error, t.recovery.sendPermanentDeleteFailed)
    }
  }

  const onPermanentDelete = async () => {
    if (!queriedAccount || !canOperate) return

    const code = permanentDeleteCode.trim()
    if (!code) {
      setPermanentDeleteCodeError(t.recovery.permanentDeleteCodeRequired)
      return
    }

    setPermanentDeleteCodeError(null)

    messageApi.open({
      type: 'loading',
      content: t.common.submittingLoading,
      duration: 0
    })

    try {
      const result = await permanentlyDeleteAccount({
        code: queriedAccount.queryCode,
        permanentDeleteCode: code
      })
      messageApi.destroy()

      if (!result.isSuccess) {
        messageApi.error(localizeKnown(result.message))
        return
      }

      setCompletedAction('permanent-delete')
    } catch (error) {
      messageApi.destroy()
      showRequestError(error, t.recovery.permanentDeleteFailed)
    }
  }

  const querySendLabel =
    queryCooldownSeconds > 0 ? fill(t.auth.resendIn, { seconds: queryCooldownSeconds }) : t.recovery.sendQueryCode
  const permanentDeleteSendLabel =
    permanentDeleteCooldownSeconds > 0
      ? fill(t.auth.resendIn, { seconds: permanentDeleteCooldownSeconds })
      : t.recovery.sendPermanentDeleteCode

  return (
    <AuthShell>
      {contextHolder}

      <div className="w-full max-w-120 p-4">
        <Title level={3}>{t.recovery.title}</Title>

        {completedAction === 'restore' ? (
          <Result
            status="success"
            title={
              <span>
                {t.recovery.restored}{' '}
                <Link href={href('/login')}>{t.recovery.goToLogin}</Link>
              </span>
            }
          />
        ) : null}

        {completedAction === 'permanent-delete' ? <Result status="success" title={t.recovery.permanentlyDeleted} /> : null}

        {completedAction === null ? (
          <>
            {showQueryLookup ? (
              <>
                <Form
                  form={usernameForm}
                  name="account-recovery-username"
                  size="large"
                  onFinish={onSendQueryCode}
                  disabled={busy}
                  autoComplete="off"
                >
                  <Form.Item
                    name="username"
                    rules={[{ required: true, whitespace: true, message: t.auth.usernameRequired, transform: trimValue }]}
                  >
                    <Input prefix={<UserOutlined />} placeholder={t.auth.username} allowClear autoComplete="username" />
                  </Form.Item>

                  <Form.Item>
                    <Button
                      block
                      type="primary"
                      htmlType="submit"
                      disabled={busy || queryCooldownSeconds > 0}
                    >
                      {isPendingSendQueryToken ? t.common.submitting : querySendLabel}
                    </Button>
                  </Form.Item>
                </Form>

                {querySendMessage ? <Paragraph>{querySendMessage}</Paragraph> : null}

                <Form
                  form={queryForm}
                  name="account-recovery-query"
                  size="large"
                  onFinish={onQueryAccount}
                  disabled={busy}
                  autoComplete="off"
                >
                  <Form.Item
                    name="code"
                    rules={[{ required: true, whitespace: true, message: t.recovery.queryCodeRequired, transform: trimValue }]}
                  >
                    <Input prefix={<SafetyOutlined />} placeholder={t.recovery.queryCode} allowClear autoComplete="one-time-code" />
                  </Form.Item>

                  <Form.Item>
                    <Button block htmlType="submit" disabled={busy}>
                      {isPendingQueryDeletedAccount ? t.common.submitting : t.recovery.queryAccount}
                    </Button>
                  </Form.Item>
                </Form>
              </>
            ) : null}

            {queriedAccount ? (
              <div className="mt-4">
                <Paragraph>
                  <Text strong>{t.auth.username}: </Text>
                  {queriedAccount.username}
                </Paragraph>
                <Paragraph>
                  <Text strong>{t.recovery.deletionTime}: </Text>
                  {utils.formatDateString(queriedAccount.deletedAt)}
                </Paragraph>
                <Paragraph>
                  <Text strong>{t.recovery.restoreDeadline}: </Text>
                  {utils.formatDateString(queriedAccount.permanentlyDeleteTime)}
                </Paragraph>
                {pageExpired ? (
                  <Paragraph type="danger">{t.recovery.pageExpired}</Paragraph>
                ) : (
                  <Paragraph>{fill(t.recovery.pageValidity, { time: formatMmSs(validitySeconds) })}</Paragraph>
                )}

                <Button
                  block
                  type="primary"
                  htmlType="button"
                  className="mb-3"
                  disabled={!canOperate || busy}
                  onClick={() => void onRestore()}
                >
                  {isPendingRestoreAccount ? t.common.submitting : t.recovery.restore}
                </Button>

                <Button
                  block
                  htmlType="button"
                  className="mb-3"
                  disabled={!canOperate || busy || permanentDeleteCooldownSeconds > 0}
                  onClick={() => void onSendPermanentDeleteCode()}
                >
                  {isPendingSendPermanentDeleteToken ? t.common.submitting : permanentDeleteSendLabel}
                </Button>

                {permanentDeleteSendMessage ? <Paragraph>{permanentDeleteSendMessage}</Paragraph> : null}

                {permanentDeleteCodeReady ? (
                  <div>
                    <Input
                      size="large"
                      prefix={<SafetyOutlined />}
                      placeholder={t.recovery.permanentDeleteCode}
                      allowClear
                      autoComplete="one-time-code"
                      value={permanentDeleteCode}
                      disabled={!canOperate || busy}
                      status={permanentDeleteCodeError ? 'error' : undefined}
                      onChange={(event) => {
                        setPermanentDeleteCode(event.target.value)
                        if (permanentDeleteCodeError) setPermanentDeleteCodeError(null)
                      }}
                      onPressEnter={() => void onPermanentDelete()}
                    />
                    {permanentDeleteCodeError ? (
                      <Paragraph type="danger" className="mt-1 mb-2">
                        {permanentDeleteCodeError}
                      </Paragraph>
                    ) : null}
                    <Button
                      block
                      danger
                      htmlType="button"
                      className="mt-3"
                      disabled={!canOperate || busy}
                      onClick={() => void onPermanentDelete()}
                    >
                      {isPendingPermanentDeleteAccount ? t.common.submitting : t.recovery.permanentlyDelete}
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </AuthShell>
  )
}

export default AccountRecoveryPage
