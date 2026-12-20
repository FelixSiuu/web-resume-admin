import SectionTitle from '@/components/sectionTitle'
import AccountCard from '@/components/account/AccountCard'
import { messagesForSegment } from '@/i18n/messages'

export default async function AccountPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const t = messagesForSegment(lang)

  return (
    <>
      <SectionTitle>{t.nav.account}</SectionTitle>
      <AccountCard />
    </>
  )
}
