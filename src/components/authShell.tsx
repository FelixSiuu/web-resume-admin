'use client'

import MyHeader from '@/components/myHeader'
import { Layout } from 'antd'

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Layout>
        <MyHeader showAccountActions={false} />
        <main className="flex flex-1 items-center justify-center bg-white">{children}</main>
      </Layout>
    </div>
  )
}
