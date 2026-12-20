import ProjectForm from '@/components/project/ProjectForm'
import SectionTitle from '@/components/sectionTitle'
import { messagesForSegment } from '@/i18n/messages'

export default async function NewProjectPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.pages.addProject}</SectionTitle>
      <ProjectForm mode="add" />
    </>
  )
}
