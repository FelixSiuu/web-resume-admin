'use client'

import { useParams } from 'next/navigation'
import ProjectForm from '@/components/project/ProjectForm'
import SectionTitle from '@/components/sectionTitle'
import { useI18n } from '@/i18n/useI18n'

export default function ProjectDetailPage() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug
  const { t } = useI18n()

  return (
    <>
      <SectionTitle>{t.pages.editProject}</SectionTitle>
      <ProjectForm mode="edit" slug={slug} />
    </>
  )
}
