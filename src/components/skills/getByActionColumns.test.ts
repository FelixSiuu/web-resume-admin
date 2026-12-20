import { describe, expect, it } from 'vitest'
import { messagesFor } from '@/i18n/messages'
import { getActionColums } from './getByActionColumns'

describe('core skills field titles', () => {
  it('keeps multilingual titles fixed in the Simplified Chinese UI', () => {
    const titles = getActionColums({ onEdit: () => undefined, onDelete: () => undefined, onSave: () => undefined, onCancel: () => undefined }, () => false, messagesFor('zh-CN')).map((column) => column.title)

    expect(titles).toEqual(expect.arrayContaining(['summary', 'summary (繁體中文)', 'summary (简体中文)', 'details', 'details (繁體中文)', 'details (简体中文)', '创建时间', '更新时间']))
    expect(titles).not.toContain('摘要')
    expect(titles).not.toContain('详情')
  })
})
