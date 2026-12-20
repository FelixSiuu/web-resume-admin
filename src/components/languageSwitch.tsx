'use client'

import { GlobalOutlined } from '@ant-design/icons'
import { Button, Dropdown } from 'antd'
import { usePathname, useRouter } from 'next/navigation'
import { LOCALE_LABELS, LOCALES, localeFromPathname, replaceLocaleInPath, type Locale } from '@/i18n/locale'

export default function LanguageSwitch() {
  const router = useRouter()
  const pathname = usePathname() || '/'
  const locale = localeFromPathname(pathname)

  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items: LOCALES.map((item) => ({
          key: item,
          label: LOCALE_LABELS[item]
        })),
        onClick: ({ key }) => {
          const next = replaceLocaleInPath(pathname, key as Locale)
          const search = typeof window === 'undefined' ? '' : window.location.search
          router.push(`${next}${search}`)
        }
      }}
    >
      <Button type="link" htmlType="button" icon={<GlobalOutlined />}>
        {LOCALE_LABELS[locale]}
      </Button>
    </Dropdown>
  )
}
