'use client'

import { useMemo, useState } from 'react'
import { HomeOutlined, UserOutlined, StarOutlined, HistoryOutlined, BookOutlined, FilePdfOutlined, ContactsOutlined, ProjectOutlined, SettingOutlined } from '@ant-design/icons'
import { Layout, Menu } from 'antd'
import type { MenuProps } from 'antd'
import { usePathname, useRouter } from 'next/navigation'

const { Sider } = Layout

const siderStyle: React.CSSProperties = {
  overflow: 'auto',
  height: '100vh',
  position: 'sticky',
  insetInlineStart: 0,
  top: 0,
};

const MenuItems = [
  {
    key: '/overview',
    icon: <HomeOutlined />,
    label: 'Overview'
  },
  {
    key: '/overview/aboutme',
    icon: <UserOutlined />,
    label: 'About Me'
  },
  {
    key: '/overview/coreskills',
    icon: <StarOutlined />,
    label: 'Core Skills'
  },
  {
    key: '/overview/workingexperience',
    icon: <HistoryOutlined />,
    label: 'Working Experience'
  },
  {
    key: '/overview/education',
    icon: <BookOutlined />,
    label: 'Education'
  },
  {
    key: '/overview/contact',
    icon: <ContactsOutlined />,
    label: 'Contact'
  },
  {
    key: '/overview/projects',
    icon: <ProjectOutlined />,
    label: 'Projects'
  },
  {
    key: '/overview/export-pdf',
    icon: <FilePdfOutlined />,
    label: 'Export PDF'
  },
  {
    key: '/overview/account',
    icon: <SettingOutlined />,
    label: 'Account'
  }
]

export const resolveSelectedKey = (pathname: string) => {
  const matches = MenuItems.filter((item) => pathname === item.key || pathname.startsWith(`${item.key}/`))
  matches.sort((left, right) => right.key.length - left.key.length)
  return matches[0]?.key ?? pathname
}

export default function MySider() {
  const [collapsed, setCollapsed] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const selectedKey = useMemo(() => resolveSelectedKey(pathname), [pathname])

  const onClick: MenuProps['onClick'] = (e) => {
    router.push(e.key)
  }

  return (
    <Sider collapsible breakpoint="xs" collapsed={collapsed} onCollapse={(value) => setCollapsed(value)} style={siderStyle}>
      <Menu theme="dark" mode="inline" items={MenuItems} selectedKeys={[selectedKey]} onClick={onClick} />
    </Sider>
  )
}
