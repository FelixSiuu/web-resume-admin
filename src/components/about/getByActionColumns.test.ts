import { describe, expect, it } from 'vitest'
import { messagesFor } from '@/i18n/messages'
import { getActionColums } from './getByActionColumns'

describe('about field titles', () => {
  it('keeps paragraph titles fixed in the Traditional Chinese UI', () => {
    const titles = getActionColums({ onEdit: () => undefined, onDelete: () => undefined, onSave: () => undefined, onCancel: () => undefined }, () => false, messagesFor('zh-HK')).map((column) => column.title)

    expect(titles).toEqual(expect.arrayContaining(['paragraph', 'paragraph (繁體中文)', 'paragraph (简体中文)', '建立時間', '更新時間']))
    expect(titles).not.toContain('段落')
  })
})
