import SectionTitle from '@/components/sectionTitle'
import ContactCard from '@/components/contact/contactCard'
import { messagesForSegment } from '@/i18n/messages'

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.nav.contact}</SectionTitle>
      <ContactCard />
    </>
  )
}
