import type { Messages } from '@/i18n/messages'
import { contentLanguageLabel } from '@/i18n/locale'
import { utils } from '@/utils'
import { Button, Popconfirm, Space } from 'antd'
import type { ColumnType } from 'antd/es/table'
import { QuestionCircleOutlined } from '@ant-design/icons'

interface ColumnActions<T> {
  onEdit: (record: T) => void
  onDelete: (key: number) => void
  onSave: (key: number) => void
  onCancel: (record: T) => void
}

// 🎯 利用 Omit 抽離原有的 onCell，並自己精準宣告擴充後的結構
export type EditableColumnType<T> = Omit<ColumnType<T>, 'onCell'> & {
  isLongText?: boolean // 是否長文字？是：使用textArea
  editable?: boolean // 是否可編輯
  dataIndex?: string
  required?: boolean
  title?: React.ReactNode // 確保 map 內讀取 title 時型別相容
  onCell?: (record: T) => React.HTMLAttributes<HTMLElement> // 👈 關鍵：綁定你的 Data 泛型
}

export type EditableColumnsType<T> = EditableColumnType<T>[]

export const getActionColums = <T extends CoreSkill>(actions: ColumnActions<T>, isEditing: (record: T) => boolean, t: Messages): EditableColumnsType<T> => [
  // {
  //   title: 'id',
  //   dataIndex: 'id',
  //   key: 'id'
  // },
  {
    title: t.columns.summary,
    dataIndex: 'summary',
    key: 'summary',
    editable: true,
  },
  {
    title: contentLanguageLabel('summary', 'zh-HK'),
    dataIndex: 'summaryZhHk',
    key: 'summaryZhHk',
    editable: true,
    required: false
  },
  {
    title: contentLanguageLabel('summary', 'zh-CN'),
    dataIndex: 'summaryZhCn',
    key: 'summaryZhCn',
    editable: true,
    required: false
  },
  {
    title: t.columns.details,
    dataIndex: 'details',
    key: 'details',
    editable: true,
    isLongText: true
  },
  {
    title: contentLanguageLabel('details', 'zh-HK'),
    dataIndex: 'detailsZhHk',
    key: 'detailsZhHk',
    editable: true,
    isLongText: true,
    required: false
  },
  {
    title: contentLanguageLabel('details', 'zh-CN'),
    dataIndex: 'detailsZhCn',
    key: 'detailsZhCn',
    editable: true,
    isLongText: true,
    required: false
  },
  {
    title: t.columns.createTime,
    dataIndex: 'createTime',
    key: 'createTime',
    render: (_, record) => {
      return <>{!!record.createTime && utils.formatDateString(record.createTime)}</>
    }
  },
  {
    title: t.columns.updateTime,
    dataIndex: 'updateTime',
    key: 'updateTime',
    render: (_, record) => {
      return <>{!!record.updateTime && utils.formatDateString(record.updateTime)}</>
    }
  },
  {
    title: t.common.action,
    key: 'action',
    fixed: 'right',
    render: (_, record) => {
      const editing = isEditing(record)
      return editing ? (
        <Space size="small">
          <Button type="primary" onClick={() => actions.onSave(record.id)}>
            {t.common.save}
          </Button>

          <Popconfirm title={t.common.sureToCancel} onConfirm={() => actions.onCancel(record)} okText={t.common.ok} cancelText={t.common.cancel}>
            <Button>{t.common.cancel}</Button>
          </Popconfirm>
        </Space>
      ) : (
        <Space>
          <Button type="link" onClick={() => actions.onEdit(record)}>
            {t.common.edit}
          </Button>

          <Popconfirm title={t.common.deleteTheData} onConfirm={() => actions.onDelete(record.id)} description={t.common.areYouSure} okText={t.common.ok} cancelText={t.common.cancel} icon={<QuestionCircleOutlined style={{ color: 'red' }} />}>
            <Button type="link" danger>
              {t.common.deleteLower}
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  }
]
