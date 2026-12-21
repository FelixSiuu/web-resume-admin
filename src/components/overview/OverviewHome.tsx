'use client'

import { useMemo, useState } from 'react'
import axios from 'axios'
import { Button, Card, Radio, Space, Spin, Tag, Typography } from 'antd'
import { LinkOutlined } from '@ant-design/icons'
import { useRouter } from 'next/navigation'
import { fill } from '@/i18n/fill'
import { LOCALES, type Locale } from '@/i18n/locale'
import { useI18n } from '@/i18n/useI18n'
import { useEmailQuery } from '@/hooks/useAccountHooks'
import { executePublicGet } from '@/services/publicApi.service'
import { useAuthStore } from '@/stores/auth.store'
import { buildPublicApiUrl, publicEndpoints, type PublicEndpoint } from '@/utils/publicEndpoints'
import { getOverviewPublicApiLang, setOverviewPublicApiLang } from './publicApiLang'
import { useSessionProbe } from './useSessionProbe'

const { Paragraph, Text, Title, Link } = Typography

const repositoryLinks = [
  { label: 'Admin', href: 'https://github.com/FelixSiuu/web-resume-admin' },
  { label: 'Backend', href: 'https://github.com/FelixSiuu/java-resume-backend-public' }
] as const

const editorLinks = [
  { href: '/overview/aboutme', labelKey: 'aboutMe' },
  { href: '/overview/coreskills', labelKey: 'coreSkills' },
  { href: '/overview/workingexperience', labelKey: 'workingExperience' },
  { href: '/overview/education', labelKey: 'education' },
  { href: '/overview/contact', labelKey: 'contact' },
  { href: '/overview/projects', labelKey: 'projects' },
  { href: '/overview/export-pdf', labelKey: 'exportPdf' },
  { href: '/overview/account', labelKey: 'account' }
] as const

const contiguousTextStyle = {
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere'
} as const

type ExecuteState = {
  loading: boolean
  body?: string
  error?: string
}

const messageFromUnknown = (error: unknown): string | undefined => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    if (typeof data === 'object' && data !== null && typeof (data as { message?: unknown }).message === 'string') {
      const message = (data as { message: string }).message
      if (message) return message
    }
  }

  if (error instanceof Error && error.message) return error.message
  return undefined
}

const PublicEndpointRow = ({
  endpoint,
  url,
  state,
  onExecute
}: {
  endpoint: PublicEndpoint & { action: string; actionLabel: string }
  url: string
  state?: ExecuteState
  onExecute: (endpoint: PublicEndpoint, url: string) => void
}) => {
  return (
    <div className="mb-4">
      <Text strong>{endpoint.label}</Text>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <code className="min-w-0 max-w-full flex-1 text-sm" style={{ display: 'block', ...contiguousTextStyle }}>
          {url}
        </code>
        <Button type="primary" aria-label={endpoint.actionLabel} loading={state?.loading} onClick={() => onExecute(endpoint, url)}>
          {endpoint.action}
        </Button>
      </div>
      {state?.body && (
        <pre className="mt-2 mb-0 max-w-full bg-[#333333] p-2 rounded-md" style={contiguousTextStyle}>
          <code className="block text-sm font-['Courier_New',monospace] text-white" style={contiguousTextStyle}>
            {state.body}
          </code>
        </pre>
      )}
      {state?.error && (
        <Text type="danger" className="mt-2 block">
          {state.error}
        </Text>
      )}
    </div>
  )
}

export default function OverviewHome() {
  const { t, href } = useI18n()
  const { sessionSettled } = useSessionProbe()
  const router = useRouter()
  const username = useAuthStore((state) => state.user?.username)
  const { emailStatus, isLoadingEmail, emailError } = useEmailQuery(sessionSettled)
  const [executions, setExecutions] = useState<Record<string, ExecuteState>>({})
  const [publicApiLang, setPublicApiLang] = useState<Locale | undefined>(() => getOverviewPublicApiLang())

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? ''
  const publicSiteUrl = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL?.trim() ?? ''

  const endpointRows = useMemo(() => {
    if (!apiBase || !username) return []
    return publicEndpoints.map((endpoint) => {
      const label = t.publicApi[endpoint.key as keyof typeof t.publicApi]
      return {
        endpoint: {
          ...endpoint,
          label,
          action: t.overview.execute,
          actionLabel: fill(t.overview.executeLabel, { label })
        },
        url: buildPublicApiUrl(apiBase, username, endpoint, publicApiLang)
      }
    })
  }, [apiBase, username, t, publicApiLang])

  const emailMessage = messageFromUnknown(emailError)

  const onExecute = async (endpoint: PublicEndpoint, url: string) => {
    setExecutions((current) => ({
      ...current,
      [endpoint.key]: { loading: true }
    }))

    try {
      const body = await executePublicGet(url)
      setExecutions((current) => ({
        ...current,
        [endpoint.key]: { loading: false, body }
      }))
    } catch (error) {
      setExecutions((current) => ({
        ...current,
        [endpoint.key]: { loading: false, error: messageFromUnknown(error) }
      }))
    }
  }

  return (
    <Space orientation="vertical" size="large" style={{ display: 'flex' }}>
      <div className='p-4'>
        <Title level={3} style={{ marginBottom: 0 }}>
          {username ? fill(t.overview.welcomeUser, { name: username }) : t.overview.welcome}
        </Title>
        {!username && (
          <Paragraph type="secondary" className="mb-0 mt-2">
            {t.overview.noUsername}
          </Paragraph>
        )}
      </div>

      <Card>
        <Title level={5}>{t.overview.publicSite}</Title>
        {publicSiteUrl ? (
          <a href={publicSiteUrl} target="_blank" rel="noopener noreferrer" >
            <LinkOutlined />{" "}{publicSiteUrl}
          </a>
        ) : (
          <Text type="secondary">{t.overview.publicSiteMissing}</Text>
        )}
      </Card>

      <Card>
        <Title level={5}>{t.overview.repositories}</Title>
        <Space orientation="vertical">
          {repositoryLinks.map((repo) => (
            <div key={repo.href}>
              <Text className="mr-2">{repo.label === 'Admin' ? t.overview.adminRepo : t.overview.backendRepo}</Text>
              <Link href={repo.href} target="_blank" rel="noopener noreferrer">
                <LinkOutlined />{" "}{repo.href}
              </Link>
            </div>
          ))}
        </Space>
      </Card>

      <Card>
        <Title level={5}>{t.overview.email}</Title>
        {(isLoadingEmail || !sessionSettled) && <Spin size="small" />}
        {emailMessage && <Text type="danger">{emailMessage}</Text>}
        {emailStatus && (
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {emailStatus.email && <Text>{emailStatus.email}</Text>}
              <Tag color={emailStatus.verified ? 'success' : 'orange'}>{emailStatus.verified ? t.overview.verified : t.overview.unverified}</Tag>
            </div>
            {emailStatus.nextStepMessage && (
              <Text type="secondary" className="block">
                {emailStatus.nextStepMessage}
              </Text>
            )}
          </div>
        )}
        <Button type="link" style={{ paddingInline: 0 }} onClick={() => router.push(href('/overview/account'))}>
          {t.overview.manageEmail}
        </Button>
      </Card>

      <Card>
        <Title level={5}>{t.overview.editResume}</Title>
        <Space wrap size="medium">
          {editorLinks.map((item) => (
            <Button key={item.href} type="link" style={{ paddingInline: 0 }} onClick={() => router.push(href(item.href))}>
              {item.labelKey === 'workingExperience' ? t.pages.workingExperience : t.nav[item.labelKey]}
            </Button>
          ))}
        </Space>
      </Card>

      <Card>
        <Title level={5}>{t.overview.publicApi}</Title>
        <Paragraph className="mb-2">{t.overview.publicApiIntro}</Paragraph>
        <Paragraph className="mb-3">{t.overview.publicApiLanguage}</Paragraph>
        <div className="mb-4">
          <Text className="mr-3">{t.overview.publicApiLangLabel}</Text>
          <Radio.Group
            aria-label={t.overview.publicApiLangLabel}
            name="overview-public-api-lang"
            value={publicApiLang ?? null}
            onChange={(event) => {
              const next = event.target.value as Locale
              setOverviewPublicApiLang(next)
              setPublicApiLang(next)
            }}
          >
            {LOCALES.map((locale) => (
              <Radio key={locale} value={locale}>
                {locale}
              </Radio>
            ))}
          </Radio.Group>
        </div>
        {!apiBase && <Text type="secondary">{t.overview.apiBaseMissing}</Text>}
        {apiBase && !username && <Text type="secondary">{t.overview.apiUsernameMissing}</Text>}
        {endpointRows.map(({ endpoint, url }) => (
          <PublicEndpointRow
            key={endpoint.key}
            endpoint={endpoint}
            url={url}
            state={executions[endpoint.key]}
            onExecute={(item, itemUrl) => {
              void onExecute(item, itemUrl)
            }}
          />
        ))}
      </Card>
    </Space>
  )
}
