'use client'

import { useEffect, useRef, useState } from 'react'
import type { InputRef } from 'antd'
import { Button, Form, Input, Modal, Typography } from 'antd'
import { useDeleteAccountMutation, useRequestDeleteTokenMutation } from '@/hooks/useAccountHooks'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'

const { Paragraph, Text, Title } = Typography

const VERIFICATION_CODE_PATTERN = /^[A-Za-z0-9]{6}$/

type DeleteStep = 'confirm' | 'verify'

type Notice = {
  message: string
  tone: 'default' | 'danger'
}

type DeleteCodeForm = {
  code: string
}

const cooldownSecondsFrom = (data: CoolDownVo | null | undefined): number | undefined => {
  if (!data || typeof data.cd !== 'number' || !Number.isFinite(data.cd)) return undefined
  return data.cd > 0 ? data.cd : 0
}

const toNotice = (message: string, tone: Notice['tone']): Notice | null => (message ? { message, tone } : null)

/** Use the backend mask as-is. Null, missing, or blank means there is nothing to append. */
const concreteMaskedEmail = (data: CoolDownVo | null | undefined): string | null => {
  if (!data || typeof data.email !== 'string') return null
  const value = data.email.trim()
  return value.length > 0 ? value : null
}

const isValidateError = (error: unknown): error is { errorFields: unknown } =>
  typeof error === 'object' && error !== null && 'errorFields' in error

const DeleteAccountSection = () => {
  const { t, localizeKnown } = useI18n()
  const resendLabel = (seconds: number) => (seconds > 0 ? fill(t.deleteAccount.resendIn, { seconds }) : t.deleteAccount.resend)
  const [form] = Form.useForm<DeleteCodeForm>()
  const codeValue = Form.useWatch('code', form)
  const codeInputRef = useRef<InputRef>(null)
  const openRef = useRef(false)
  const inFlight = useRef(false)
  const requestGeneration = useRef(0)
  const { deleteAccount, isPendingDeleteAccount } = useDeleteAccountMutation()
  const { requestDeleteToken, isPendingRequestDeleteToken } = useRequestDeleteTokenMutation()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<DeleteStep>('confirm')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [showUnverifiedPrompt, setShowUnverifiedPrompt] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null)

  const busy = isPendingRequestDeleteToken || isPendingDeleteAccount
  const hasCode = typeof codeValue === 'string' && codeValue.trim().length > 0

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined

    const timer = window.setTimeout(() => {
      setCooldownSeconds((current) => (current > 0 ? current - 1 : 0))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [cooldownSeconds])

  useEffect(() => {
    if (!open || step !== 'verify') return undefined

    const timer = window.setTimeout(() => {
      codeInputRef.current?.focus()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [open, step])

  const resetFlow = () => {
    setStep('confirm')
    setNotice(null)
    setShowUnverifiedPrompt(false)
    setCooldownSeconds(0)
    setMaskedEmail(null)
    form.resetFields()
  }

  const applyCooldown = (data: CoolDownVo | null | undefined) => {
    const seconds = cooldownSecondsFrom(data)
    if (seconds === undefined) return
    setCooldownSeconds(seconds)
  }

  const handleOpen = () => {
    resetFlow()
    openRef.current = true
    setOpen(true)
  }

  const handleClose = () => {
    requestGeneration.current += 1
    openRef.current = false
    setOpen(false)
  }

  const handleAfterClose = () => {
    if (openRef.current) return
    resetFlow()
  }

  const handleSendCode = async () => {
    if (inFlight.current || busy) return

    inFlight.current = true
    const generation = requestGeneration.current
    const startedOnConfirm = step === 'confirm'

    try {
      const result = await requestDeleteToken()
      if (generation !== requestGeneration.current) return

      if (result.isSuccess) {
        applyCooldown(result.data)
        setNotice(toNotice(result.message, 'default'))
        setMaskedEmail(concreteMaskedEmail(result.data))
        setShowUnverifiedPrompt(false)
        setStep('verify')
        return
      }

      setMaskedEmail(null)
      const seconds = cooldownSecondsFrom(result.data)
      if (seconds !== undefined) {
        setCooldownSeconds(seconds)
        setNotice(toNotice(result.message, 'danger'))
        setShowUnverifiedPrompt(false)
        setStep('verify')
        return
      }

      setNotice(toNotice(result.message, 'danger'))
      if (startedOnConfirm) {
        setShowUnverifiedPrompt(result.data == null)
        return
      }

      setShowUnverifiedPrompt(false)
    } catch (error) {
      if (generation !== requestGeneration.current) return
      const errorText = error instanceof Error ? localizeKnown(error.message) : t.deleteAccount.sendFailed
      setMaskedEmail(null)
      setNotice({ message: errorText, tone: 'danger' })
      if (startedOnConfirm) setShowUnverifiedPrompt(false)
    } finally {
      inFlight.current = false
    }
  }

  const handleDelete = async () => {
    if (inFlight.current || busy) return

    inFlight.current = true
    const generation = requestGeneration.current

    try {
      const values = await form.validateFields()
      if (generation !== requestGeneration.current) return
      const code = values.code.trim()
      await deleteAccount({ code })
    } catch (error) {
      if (generation !== requestGeneration.current || isValidateError(error)) return
      const errorText = error instanceof Error ? localizeKnown(error.message) : t.deleteAccount.deleteFailed
      form.setFields([{ name: 'code', errors: [errorText] }])
    } finally {
      inFlight.current = false
    }
  }

  return (
    <>
      <Title level={5}>{t.deleteAccount.title}</Title>
      <Text type="secondary" className="mb-4 block">
        {t.deleteAccount.summary}
      </Text>
      <Button danger onClick={handleOpen}>
        {t.deleteAccount.button}
      </Button>

      <Modal
        title={t.deleteAccount.modalTitle}
        open={open}
        onCancel={handleClose}
        afterClose={handleAfterClose}
        okText={step === 'confirm' ? t.deleteAccount.sendCode : t.deleteAccount.permanentlyDelete}
        okType={step === 'verify' ? 'danger' : 'primary'}
        cancelText={t.common.cancel}
        confirmLoading={step === 'verify' ? isPendingDeleteAccount : isPendingRequestDeleteToken}
        okButtonProps={{
          disabled: busy || (step === 'verify' && !hasCode)
        }}
        onOk={() => {
          if (step === 'confirm') {
            void handleSendCode()
            return
          }
          void handleDelete()
        }}
        destroyOnHidden
      >
        {step === 'confirm' ? (
          <>
            <ol className="mb-4 list-decimal pl-5">
              <li>{t.deleteAccount.confirmScheduledDelete}</li>
              <li>{t.deleteAccount.confirmRestoreWindow}</li>
              <li>{t.deleteAccount.confirmNoRestoreAfter}</li>
              <li>{t.deleteAccount.confirmPermanentDeleteEarly}</li>
              <li>{t.deleteAccount.confirmPublicResumeHidden}</li>
            </ol>
            <Paragraph className="mb-0">
              {t.deleteAccount.sendHint}
            </Paragraph>
            {notice && (
              <Paragraph type={notice.tone === 'danger' ? 'danger' : undefined} className="mt-3 mb-0">
                {notice.message}
              </Paragraph>
            )}
            {showUnverifiedPrompt && (
              <Paragraph className="mt-3 mb-0">{t.deleteAccount.verifyFirst}</Paragraph>
            )}
          </>
        ) : (
          <>
            {notice && (
              <Paragraph type={notice.tone === 'danger' ? 'danger' : undefined}>
                {notice.message}
                {maskedEmail ? (
                  <>
                    {' '}
                    <strong>{maskedEmail}</strong>
                  </>
                ) : null}
              </Paragraph>
            )}
            {!notice && maskedEmail ? (
              <Paragraph>
                <strong>{maskedEmail}</strong>
              </Paragraph>
            ) : null}
            <Paragraph>{t.deleteAccount.cannotUndo}</Paragraph>
            <Form form={form} layout="vertical" requiredMark={false} autoComplete="off" disabled={busy} onFinish={() => void handleDelete()}>
              <Form.Item
                name="code"
                label={t.deleteAccount.codeLabel}
                rules={[
                  {
                    validator: async (_, value: unknown) => {
                      const code = typeof value === 'string' ? value.trim() : ''
                      if (!code) throw new Error(t.deleteAccount.codeRequired)
                      if (!VERIFICATION_CODE_PATTERN.test(code)) {
                        throw new Error(t.deleteAccount.codePattern)
                      }
                    }
                  }
                ]}
              >
                <Input
                  ref={codeInputRef}
                  autoFocus
                  autoComplete="one-time-code"
                  autoCapitalize="off"
                  spellCheck={false}
                  maxLength={6}
                  placeholder={t.deleteAccount.codePlaceholder}
                />
              </Form.Item>
              <Button
                type="link"
                htmlType="button"
                className="px-0"
                disabled={cooldownSeconds > 0 || busy}
                onClick={() => void handleSendCode()}
              >
                {resendLabel(cooldownSeconds)}
              </Button>
            </Form>
          </>
        )}
      </Modal>
    </>
  )
}

export default DeleteAccountSection
