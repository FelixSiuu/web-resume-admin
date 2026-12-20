import { notFound } from 'next/navigation'
import { canonicalizeLocale } from '@/i18n/locale'

export default async function AdminLocaleLayout({
  children,
  params
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ lang: string }>
}>) {
  const { lang } = await params
  if (!canonicalizeLocale(lang)) notFound()
  return children
}
