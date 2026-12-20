import SectionTitle from '@/components/sectionTitle'
import WorkingExperience from '@/components/working/workingExperience'
import { messagesForSegment } from '@/i18n/messages'

export default async function WorkingExperiencePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.pages.workingExperience}</SectionTitle>
      <WorkingExperience />
    </>
  )
}
