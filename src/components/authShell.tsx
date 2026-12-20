'use client'

import MyHeader from '@/components/myHeader'

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <MyHeader showAccountActions={false} />
      <main className="flex flex-1 items-center justify-center">{children}</main>
    </div>
  )
}
