'use client'

import { GlobalOutlined } from '@ant-design/icons'
import { Button, Dropdown } from 'antd'
import { usePathname, useRouter } from 'next/navigation'
import { LOCALE_LABELS, LOCALES, localeFromPathname, replaceLocaleInPath, stripLocale, type Locale } from '@/i18n/locale'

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
          const href = `${next}${search}`
          // About This Site is left only with Back, so a language change must not stack another history entry.
          if (stripLocale(pathname) === '/about-this-site') {
            router.replace(href)
            return
          }
          router.push(href)
        }
      }}
    >
      <Button type="link" htmlType="button" icon={<GlobalOutlined />}>
        {LOCALE_LABELS[locale]}
      </Button>
    </Dropdown>
  )
}
