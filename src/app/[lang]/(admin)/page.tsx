import { messagesForSegment } from '@/i18n/messages'

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white sm:items-start">{t.pages.home}</main>
    </div>
  )
}
