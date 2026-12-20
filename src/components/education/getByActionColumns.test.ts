import { describe, expect, it } from 'vitest'
import { messagesFor } from '@/i18n/messages'
import { getActionColums } from './getByActionColumns'

describe('education field titles', () => {
  it('keeps multilingual titles fixed and lets date titles follow the Traditional Chinese UI', () => {
    const titles = getActionColums({ onEdit: () => undefined, onDelete: () => undefined, onSave: () => undefined, onCancel: () => undefined }, () => false, messagesFor('zh-HK')).map((column) => column.title)

    expect(titles).toEqual(expect.arrayContaining(['institution', 'institution (繁體中文)', 'institution (简体中文)', 'degree', 'degree (繁體中文)', 'degree (简体中文)', 'major', 'major (繁體中文)', 'major (简体中文)', 'location', 'location (繁體中文)', 'location (简体中文)', '開始日期', '結束日期']))
    expect(titles).not.toContain('院校')
    expect(titles).not.toContain('學位')
    expect(titles).not.toContain('主修')
    expect(titles).not.toContain('地點')
  })
})
