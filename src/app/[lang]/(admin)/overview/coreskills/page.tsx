import SectionTitle from '@/components/sectionTitle'
import CoreSkills from '@/components/skills/coreSkills'
import { messagesForSegment } from '@/i18n/messages'

export default async function CoreskillsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.nav.coreSkills}</SectionTitle>
      <CoreSkills />
    </>
  )
}
