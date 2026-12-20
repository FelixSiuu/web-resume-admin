import type { Messages } from '@/i18n/messages'
import { contentLanguageLabel } from '@/i18n/locale'
import { Button, Popconfirm, Space } from 'antd'
import { ColumnType } from 'antd/es/table'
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

export const getActionColums = <T extends Education>(actions: ColumnActions<T>, isEditing: (record: T) => boolean, t: Messages): EditableColumnsType<T> => [
  // {
  //   title: 'id',
  //   dataIndex: 'id',
  //   key: 'id'
  // },
  {
    title: t.columns.startDate,
    dataIndex: 'startDate',
    key: 'startDate',
    editable: true
  },
  {
    title: t.columns.endDate,
    dataIndex: 'endDate',
    key: 'endDate',
    editable: true
  },
  {
    title: t.columns.institution,
    dataIndex: 'institution',
    key: 'institution',
    editable: true
  },
  {
    title: contentLanguageLabel('institution', 'zh-HK'),
    dataIndex: 'institutionZhHk',
    key: 'institutionZhHk',
    editable: true,
    required: false
  },
  {
    title: contentLanguageLabel('institution', 'zh-CN'),
    dataIndex: 'institutionZhCn',
    key: 'institutionZhCn',
    editable: true,
    required: false
  },
  {
    title: t.columns.degree,
    dataIndex: 'degree',
    key: 'degree',
    editable: true,
    required: false // 這裡特別標註 degree 欄位不需要必填
  },
  {
    title: contentLanguageLabel('degree', 'zh-HK'),
    dataIndex: 'degreeZhHk',
    key: 'degreeZhHk',
    editable: true,
    required: false
  },
  {
    title: contentLanguageLabel('degree', 'zh-CN'),
    dataIndex: 'degreeZhCn',
    key: 'degreeZhCn',
    editable: true,
    required: false
  },
  {
    title: t.columns.major,
    dataIndex: 'major',
    key: 'major',
    editable: true
  },
  {
    title: contentLanguageLabel('major', 'zh-HK'),
    dataIndex: 'majorZhHk',
    key: 'majorZhHk',
    editable: true,
    required: false
  },
  {
    title: contentLanguageLabel('major', 'zh-CN'),
    dataIndex: 'majorZhCn',
    key: 'majorZhCn',
    editable: true,
    required: false
  },
  {
    title: t.columns.location,
    dataIndex: 'location',
    key: 'location',
    editable: true
  },
  {
    title: contentLanguageLabel('location', 'zh-HK'),
    dataIndex: 'locationZhHk',
    key: 'locationZhHk',
    editable: true,
    required: false
  },
  {
    title: contentLanguageLabel('location', 'zh-CN'),
    dataIndex: 'locationZhCn',
    key: 'locationZhCn',
    editable: true,
    required: false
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
