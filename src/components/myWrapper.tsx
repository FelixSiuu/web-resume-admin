'use client'

import React from 'react'
import { Layout, theme } from 'antd'

const { Content } = Layout

export default function MyWrapper({ children }: { children: React.ReactNode }) {
  const {
    token: { colorBgContainer, borderRadiusLG }
  } = theme.useToken()

  return (
    <Content
      style={{
        margin: '24px 16px',
        padding: 24,
        minWidth: 0,
        minHeight: 280,
        background: colorBgContainer,
        borderRadius: borderRadiusLG
      }}
    >
      {children}
    </Content>
  )
}
