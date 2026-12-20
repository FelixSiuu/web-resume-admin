import AboutMe from '@/components/about/aboutMe'
import SectionTitle from '@/components/sectionTitle'
import { messagesForSegment } from '@/i18n/messages'

export default async function AboutMePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.nav.aboutMe}</SectionTitle>
      <AboutMe />
    </>
  )
}
