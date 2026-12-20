'use client'

import { useMemo, useState } from 'react'
import { HomeOutlined, UserOutlined, StarOutlined, HistoryOutlined, BookOutlined, FilePdfOutlined, ContactsOutlined, ProjectOutlined, SettingOutlined } from '@ant-design/icons'
import { Layout, Menu } from 'antd'
import type { MenuProps } from 'antd'
import { usePathname, useRouter } from 'next/navigation'
import { localeFromPathname, stripLocale } from '@/i18n/locale'
import { useI18n } from '@/i18n/useI18n'
import type { Messages } from '@/i18n/messages'

const { Sider } = Layout

const siderStyle: React.CSSProperties = {
  overflow: 'auto',
  height: '100vh',
  position: 'sticky',
  insetInlineStart: 0,
  top: 0,
};

const menuItems: Array<{
  path: string
  icon: React.ReactNode
  label: (t: Messages) => string
}> = [
  { path: '/overview', icon: <HomeOutlined />, label: (t) => t.nav.overview },
  { path: '/overview/aboutme', icon: <UserOutlined />, label: (t) => t.nav.aboutMe },
  { path: '/overview/coreskills', icon: <StarOutlined />, label: (t) => t.nav.coreSkills },
  // The experience label stays English until a later ticket.
  { path: '/overview/workingexperience', icon: <HistoryOutlined />, label: () => 'Working Experience' },
  { path: '/overview/education', icon: <BookOutlined />, label: (t) => t.nav.education },
  { path: '/overview/contact', icon: <ContactsOutlined />, label: (t) => t.nav.contact },
  { path: '/overview/projects', icon: <ProjectOutlined />, label: (t) => t.nav.projects },
  { path: '/overview/export-pdf', icon: <FilePdfOutlined />, label: (t) => t.nav.exportPdf },
  { path: '/overview/account', icon: <SettingOutlined />, label: (t) => t.nav.account }
]

export const resolveSelectedKey = (pathname: string) => {
  const locale = localeFromPathname(pathname)
  const rest = stripLocale(pathname)
  const matches = menuItems.filter((item) => rest === item.path || rest.startsWith(`${item.path}/`))
  matches.sort((left, right) => right.path.length - left.path.length)
  const path = matches[0]?.path
  return path ? `/${locale}${path}` : pathname
}

export default function MySider() {
  const [collapsed, setCollapsed] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const { locale, t } = useI18n()
  const selectedKey = useMemo(() => resolveSelectedKey(pathname), [pathname])
  const items = useMemo(
    () =>
      menuItems.map((item) => ({
        key: `/${locale}${item.path}`,
        icon: item.icon,
        label: item.label(t)
      })),
    [locale, t]
  )

  const onClick: MenuProps['onClick'] = (e) => {
    router.push(e.key)
  }

  return (
    <Sider collapsible breakpoint="xs" collapsed={collapsed} onCollapse={(value) => setCollapsed(value)} style={siderStyle}>
      <Menu theme="dark" mode="inline" items={items} selectedKeys={[selectedKey]} onClick={onClick} />
    </Sider>
  )
}
