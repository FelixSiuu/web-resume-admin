import Education from '@/components/education/education'
import SectionTitle from '@/components/sectionTitle'
import { messagesForSegment } from '@/i18n/messages'

export default async function EducationPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.nav.education}</SectionTitle>
      <Education />
    </>
  )
}
