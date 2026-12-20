import OverviewHome from '@/components/overview/OverviewHome'
import SectionTitle from '@/components/sectionTitle'
import { messagesForSegment } from '@/i18n/messages'

export default async function Overview({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.nav.overview}</SectionTitle>
      <OverviewHome />
    </>
  )
}
