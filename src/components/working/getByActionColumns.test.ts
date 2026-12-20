import { describe, expect, it } from 'vitest'
import { messagesFor } from '@/i18n/messages'
import { getSubTableColumns, getWorkingExperienceColumns } from './getByActionColumns'

const titlesOf = (columns: Array<{ title?: unknown }>) => columns.map((column) => column.title)

describe('working experience field titles', () => {
  it('keeps multilingual titles fixed and lets date titles follow the Traditional Chinese UI', () => {
    const titles = titlesOf(getWorkingExperienceColumns({ onEdit: () => undefined, onDelete: () => undefined }, messagesFor('zh-HK')))

    expect(titles).toEqual(expect.arrayContaining(['job title', 'job title (繁體中文)', 'job title (简体中文)', 'company', 'company (繁體中文)', 'company (简体中文)', 'location', 'location (繁體中文)', 'location (简体中文)', '開始日期', '結束日期']))
    expect(titles).not.toContain('職位')
    expect(titles).not.toContain('公司')
    expect(titles).not.toContain('地點')
  })

  it('keeps responsibility titles fixed in the Simplified Chinese UI', () => {
    const titles = titlesOf(getSubTableColumns())

    expect(titles).toEqual(['title', 'title (繁體中文)', 'title (简体中文)', 'responsibility', 'responsibility (繁體中文)', 'responsibility (简体中文)'])
  })
})
