import SectionTitle from '@/components/sectionTitle'
import ProjectList from '@/components/project/ProjectList'
import { messagesForSegment } from '@/i18n/messages'

export default async function ProjectsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.nav.projects}</SectionTitle>
      <ProjectList />
    </>
  )
}
