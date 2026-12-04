'use client'

import { useMemo, useState } from 'react'
import axios from 'axios'
import { Button, Card, Space, Spin, Tag, Typography } from 'antd'
import { LinkOutlined } from '@ant-design/icons'
import { useRouter } from 'next/navigation'
import { useEmailQuery } from '@/hooks/useAccountHooks'
import { executePublicGet } from '@/services/publicApi.service'
import { useAuthStore } from '@/stores/auth.store'
import { buildPublicApiUrl, publicEndpoints, type PublicEndpoint } from '@/utils/publicEndpoints'
import { useSessionProbe } from './useSessionProbe'

const { Paragraph, Text, Title, Link } = Typography

const repositoryLinks = [
  { label: 'Admin', href: 'https://github.com/FelixSiuu/web-resume-admin' },
  { label: 'Backend', href: 'https://github.com/FelixSiuu/java-resume-backend-public' }
] as const

const editorLinks = [
  { href: '/overview/aboutme', label: 'About Me' },
  { href: '/overview/coreskills', label: 'Core Skills' },
  { href: '/overview/workingexperience', label: 'Working Experience' },
  { href: '/overview/education', label: 'Education' },
  { href: '/overview/contact', label: 'Contact' },
  { href: '/overview/projects', label: 'Projects' },
  { href: '/overview/export-pdf', label: 'Export PDF' },
  { href: '/overview/account', label: 'Account' }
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
  endpoint: PublicEndpoint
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
        <Button type="primary" aria-label={`Execute ${endpoint.label}`} loading={state?.loading} onClick={() => onExecute(endpoint, url)}>
          Execute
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
  const { sessionSettled } = useSessionProbe()
  const router = useRouter()
  const username = useAuthStore((state) => state.user?.username)
  const { emailStatus, isLoadingEmail, emailError } = useEmailQuery(sessionSettled)
  const [executions, setExecutions] = useState<Record<string, ExecuteState>>({})

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? ''
  const publicSiteUrl = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL?.trim() ?? ''

  const endpointRows = useMemo(() => {
    if (!apiBase || !username) return []
    return publicEndpoints.map((endpoint) => ({
      endpoint,
      url: buildPublicApiUrl(apiBase, username, endpoint)
    }))
  }, [apiBase, username])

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
          {username ? `Welcome, ${username}` : 'Welcome'}
        </Title>
        {!username && (
          <Paragraph type="secondary" className="mb-0 mt-2">
            The auth store has no username yet.
          </Paragraph>
        )}
      </div>

      <Card>
        <Title level={5}>Public site</Title>
        {publicSiteUrl ? (
          <a href={publicSiteUrl} target="_blank" rel="noopener noreferrer" >
            <LinkOutlined />{" "}{publicSiteUrl}
          </a>
        ) : (
          <Text type="secondary">Set NEXT_PUBLIC_PUBLIC_SITE_URL to open the public site.</Text>
        )}
      </Card>

      <Card>
        <Title level={5}>Repositories</Title>
        <Space orientation="vertical">
          {repositoryLinks.map((repo) => (
            <div key={repo.href}>
              <Text className="mr-2">{repo.label}</Text>
              <Link href={repo.href} target="_blank" rel="noopener noreferrer">
                <LinkOutlined />{" "}{repo.href}
              </Link>
            </div>
          ))}
        </Space>
      </Card>

      <Card>
        <Title level={5}>Email</Title>
        {(isLoadingEmail || !sessionSettled) && <Spin size="small" />}
        {emailMessage && <Text type="danger">{emailMessage}</Text>}
        {emailStatus && (
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {emailStatus.email && <Text>{emailStatus.email}</Text>}
              <Tag color={emailStatus.verified ? 'success' : 'orange'}>{emailStatus.verified ? 'Verified' : 'Unverified'}</Tag>
            </div>
            {emailStatus.nextStepMessage && (
              <Text type="secondary" className="block">
                {emailStatus.nextStepMessage}
              </Text>
            )}
          </div>
        )}
        <Button type="link" style={{ paddingInline: 0 }} onClick={() => router.push('/overview/account')}>
          Manage email
        </Button>
      </Card>

      <Card>
        <Title level={5}>Edit resume</Title>
        <Space wrap size="medium">
          {editorLinks.map((item) => (
            <Button key={item.href} type="link" style={{ paddingInline: 0 }} onClick={() => router.push(item.href)}>
              {item.label}
            </Button>
          ))}
        </Space>
      </Card>

      <Card>
        <Title level={5}>Public API</Title>
        {!apiBase && <Text type="secondary">Set NEXT_PUBLIC_API_BASE_URL to build public API URLs.</Text>}
        {apiBase && !username && <Text type="secondary">The auth store has no username, so public API URLs cannot be built.</Text>}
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
