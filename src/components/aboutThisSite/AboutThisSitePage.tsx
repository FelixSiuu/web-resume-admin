'use client'

import { useEffect, useState } from 'react'
import { LinkOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Form, Input, Typography, Layout, Space } from 'antd'
import { useRouter } from 'next/navigation'
import MyHeader from '@/components/myHeader'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'
import { messageService, type ContactMessageDto } from '@/services/message.service'
import { hasPreviousPage } from './history'

const { Paragraph, Text, Title } = Typography

const ADMIN_REPO = 'https://github.com/FelixSiuu/web-resume-admin'
const BACKEND_REPO = 'https://github.com/FelixSiuu/java-resume-backend-public'

type MessageFormValues = {
  name: string
  email: string
  subject?: string
  message: string
  website?: string
}

type Notice = {
  message: string
  tone: 'success' | 'error'
}

const trimValue = (value: unknown) => (typeof value === 'string' ? value.trim() : value)

const cooldownSecondsFrom = (data: CoolDownVo | null | undefined): number | undefined => {
  if (!data || typeof data.cd !== 'number' || !Number.isFinite(data.cd)) return undefined
  return data.cd > 0 ? data.cd : 0
}

export default function AboutThisSitePage() {
  const router = useRouter()
  const { t, href, localizeKnown } = useI18n()
  const [form] = Form.useForm<MessageFormValues>()
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)
  const publicSiteUrl = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL?.trim() ?? ''

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined

    const timer = window.setTimeout(() => {
      setCooldownSeconds((current) => (current > 0 ? current - 1 : 0))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [cooldownSeconds])

  const startCooldown = (data: CoolDownVo | null | undefined) => {
    const seconds = cooldownSecondsFrom(data)
    if (seconds !== undefined && seconds > 0) setCooldownSeconds(seconds)
  }

  const goBack = () => {
    if (hasPreviousPage()) {
      router.back()
      return
    }
    router.push(href('/overview'))
  }

  const onFinish = async (values: MessageFormValues) => {
    const postBody: ContactMessageDto = {
      name: values.name.trim(),
      email: values.email.trim(),
      subject: values.subject?.trim() ?? '',
      message: values.message.trim(),
      website: values.website?.trim() ?? ''
    }

    setSubmitting(true)
    setNotice(null)

    try {
      const result = await messageService.postMessage(postBody)
      const text = localizeKnown(result.message)
      setNotice({ message: text, tone: result.isSuccess ? 'success' : 'error' })
      startCooldown(result.data)
      if (result.isSuccess) form.resetFields()
    } catch (error) {
      const errorText = error instanceof Error ? localizeKnown(error.message) : t.aboutThisSite.sendFailed
      setNotice({ message: errorText, tone: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const submitLabel = cooldownSeconds > 0 ? fill(t.aboutThisSite.sendIn, { seconds: cooldownSeconds }) : t.aboutThisSite.submit

  return (
    <div className="flex min-h-screen">
      <Layout>
        <MyHeader showAccountActions={false} />
        <main className="flex-1 px-4 py-6 bg-[#f5f5f5]">
          <div className="mx-auto w-full max-w-[860px] rounded-md bg-white p-6">
            <Space orientation="vertical" size="middle">
              <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-sm text-[#1677ff]" onClick={goBack}>
                {t.aboutThisSite.back}
              </button>

              <Title level={2} style={{ marginBlock: 0 }}>
                {t.aboutThisSite.title}
              </Title>

              <Paragraph type="secondary">
                {t.aboutThisSite.introBefore}
                <a href="#disclaimer">{t.aboutThisSite.introLink}</a>
                {t.aboutThisSite.introAfter}
              </Paragraph>

              <Card>
                <Title level={5}>{t.aboutThisSite.relatedLinks}</Title>
                <div className="flex flex-col gap-2">
                  <div>
                    <Text className="mr-2">{t.aboutThisSite.adminRepo}</Text>
                    <a href={ADMIN_REPO} target="_blank" rel="noopener noreferrer">
                      <LinkOutlined /> {ADMIN_REPO}
                    </a>
                  </div>
                  <div>
                    <Text className="mr-2">{t.aboutThisSite.backendRepo}</Text>
                    <a href={BACKEND_REPO} target="_blank" rel="noopener noreferrer">
                      <LinkOutlined /> {BACKEND_REPO}
                    </a>
                  </div>
                  <div>
                    <Text className="mr-2">{t.aboutThisSite.personalSite}</Text>
                    {publicSiteUrl ? (
                      <a href={publicSiteUrl} target="_blank" rel="noopener noreferrer">
                        <LinkOutlined /> {publicSiteUrl}
                      </a>
                    ) : (
                      <Text type="secondary">{t.aboutThisSite.publicSiteMissing}</Text>
                    )}
                  </div>
                </div>
              </Card>

              <Card>
                <Title level={5}>{t.aboutThisSite.messageTitle}</Title>
                {notice && (
                  <Alert type={notice.tone} style={{ marginBottom: 16}} showIcon title={notice.message} />
                )}
                <Form form={form} name="about-this-site-message" layout="vertical" onFinish={onFinish} disabled={submitting} autoComplete="off">
                  <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                    <Form.Item
                      name="name"
                      label={t.aboutThisSite.name}
                      rules={[
                        { required: true, whitespace: true, message: t.aboutThisSite.nameRequired, transform: trimValue },
                        { max: 80, message: t.aboutThisSite.nameMax, transform: trimValue }
                      ]}
                    >
                      <Input placeholder={t.aboutThisSite.namePlaceholder} maxLength={80} />
                    </Form.Item>
                    <Form.Item
                      name="email"
                      label={t.aboutThisSite.email}
                      rules={[
                        { required: true, whitespace: true, message: t.aboutThisSite.emailRequired, transform: trimValue },
                        { type: 'email', message: t.aboutThisSite.emailInvalid, transform: trimValue }
                      ]}
                    >
                      <Input placeholder={t.aboutThisSite.emailPlaceholder} autoComplete="email" />
                    </Form.Item>
                  </div>
                  <Form.Item
                    name="subject"
                    label={t.aboutThisSite.subject}
                    rules={[{ max: 120, message: t.aboutThisSite.subjectMax, transform: trimValue }]}
                  >
                    <Input placeholder={t.aboutThisSite.subjectPlaceholder} maxLength={120} />
                  </Form.Item>
                  <Form.Item
                    name="message"
                    label={t.aboutThisSite.content}
                    rules={[
                      { required: true, whitespace: true, message: t.aboutThisSite.contentRequired, transform: trimValue },
                      { min: 10, message: t.aboutThisSite.contentMin, transform: trimValue },
                      { max: 2000, message: t.aboutThisSite.contentMax, transform: trimValue }
                    ]}
                  >
                    <Input.TextArea placeholder={t.aboutThisSite.contentPlaceholder} rows={5} maxLength={2000} />
                  </Form.Item>
                  <Form.Item name="website" label={t.aboutThisSite.website} hidden>
                    <Input tabIndex={-1} autoComplete="off" />
                  </Form.Item>
                  <div className="flex justify-end">
                    <Button type="primary" htmlType="submit" loading={submitting} disabled={submitting || cooldownSeconds > 0}>
                      {submitLabel}
                    </Button>
                  </div>
                </Form>
              </Card>

              <Card id="disclaimer">
                <Title level={5}>{t.aboutThisSite.disclaimerTitle}</Title>
                <Paragraph>{t.aboutThisSite.sensitiveIntro}</Paragraph>
                <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-md border border-[#b7eb8f] bg-[#f6ffed] p-3">
                    <Text strong className="block">
                      {t.aboutThisSite.noSellTitle}
                    </Text>
                    <Text>{t.aboutThisSite.noSellBody}</Text>
                  </div>
                  <div className="rounded-md border border-[#ffe58f] bg-[#fffbe6] p-3">
                    <Text strong className="block">
                      {t.aboutThisSite.noSensitiveTitle}
                    </Text>
                    <Text>{t.aboutThisSite.noSensitiveBody}</Text>
                  </div>
                </div>
                <Title level={5}>{t.aboutThisSite.collectedTitle}</Title>
                <ul className="mb-4 list-disc pl-5">
                  <li>{t.aboutThisSite.collectedAccount}</li>
                  <li>{t.aboutThisSite.collectedLogin}</li>
                  <li>{t.aboutThisSite.collectedResume}</li>
                  <li>{t.aboutThisSite.collectedMessages}</li>
                </ul>
                <Title level={5}>{t.aboutThisSite.purposeTitle}</Title>
                <Paragraph>{t.aboutThisSite.purposeBody}</Paragraph>
                <Title level={5}>{t.aboutThisSite.deletionTitle}</Title>
                <Paragraph className="mb-0">{t.aboutThisSite.deletionBody}</Paragraph>
              </Card>
            </Space>
          </div>
        </main>
      </Layout>
    </div>
  )
}
