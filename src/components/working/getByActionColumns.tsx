import type { Messages } from '@/i18n/messages'
import { contentLanguageLabel } from '@/i18n/locale'
import { utils } from '@/utils'
import { Button, Popconfirm, Space } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { QuestionCircleOutlined } from '@ant-design/icons'

interface ColumnActions<T> {
  onEdit: (record: T) => void
  onDelete: (record: T) => void
}

export const getWorkingExperienceColumns = <T extends WorkingExperience>(actions: ColumnActions<T>, t: Messages): ColumnsType<T> => [
  // {
  //   title: 'id',
  //   dataIndex: 'id',
  //   key: 'id'
  // },
  {
    title: t.columns.startDate,
    dataIndex: 'startDate',
    key: 'startDate'
  },
  {
    title: t.columns.endDate,
    dataIndex: 'endDate',
    key: 'endDate'
  },
  {
    title: t.columns.jobTitle,
    dataIndex: 'jobTitle',
    key: 'jobTitle'
  },
  {
    title: contentLanguageLabel('job title', 'zh-HK'),
    dataIndex: 'jobTitleZhHk',
    key: 'jobTitleZhHk'
  },
  {
    title: contentLanguageLabel('job title', 'zh-CN'),
    dataIndex: 'jobTitleZhCn',
    key: 'jobTitleZhCn'
  },
  {
    title: t.columns.company,
    dataIndex: 'company',
    key: 'company'
  },
  {
    title: contentLanguageLabel('company', 'zh-HK'),
    dataIndex: 'companyZhHk',
    key: 'companyZhHk'
  },
  {
    title: contentLanguageLabel('company', 'zh-CN'),
    dataIndex: 'companyZhCn',
    key: 'companyZhCn'
  },
  {
    title: t.columns.location,
    dataIndex: 'location',
    key: 'location'
  },
  {
    title: contentLanguageLabel('location', 'zh-HK'),
    dataIndex: 'locationZhHk',
    key: 'locationZhHk'
  },
  {
    title: contentLanguageLabel('location', 'zh-CN'),
    dataIndex: 'locationZhCn',
    key: 'locationZhCn'
  },
  {
    title: t.columns.createTime,
    dataIndex: 'createTime',
    key: 'createTime',
    render: (_, record) => {
      return <>{utils.formatDateString(record.createTime)}</>
    }
  },
  {
    title: t.columns.updateTime,
    dataIndex: 'updateTime',
    key: 'updateTime',
    render: (_, record) => {
      return <>{utils.formatDateString(record.updateTime)}</>
    }
  },
  {
    fixed: 'right',
    title: t.common.actionLower,
    key: 'action',
    render: (_, record) => (
      <Space>
        <Button type="link" onClick={() => actions.onEdit(record)}>
          {t.common.editLower}
        </Button>

        <Popconfirm title={t.common.deleteTheData} onConfirm={() => actions.onDelete(record)} description={t.common.areYouSure} okText={t.common.ok} cancelText={t.common.cancel} icon={<QuestionCircleOutlined style={{ color: 'red' }} />}>
          <Button type="link" danger>
            {t.common.deleteLower}
          </Button>
        </Popconfirm>
      </Space>
    )
  }
]

export const getSubTableColumns = <T extends KeyResponsibility>(t: Messages): ColumnsType<T> => [
  // {
  //   title: 'id',
  //   dataIndex: 'id',
  //   key: 'id'
  // },
  // {
  //   title: 'working id',
  //   dataIndex: 'workingId',
  //   key: 'workingId'
  // },
  {
    title: t.columns.title,
    dataIndex: 'title',
    key: 'title'
  },
  {
    title: contentLanguageLabel('title', 'zh-HK'),
    dataIndex: 'titleZhHk',
    key: 'titleZhHk'
  },
  {
    title: contentLanguageLabel('title', 'zh-CN'),
    dataIndex: 'titleZhCn',
    key: 'titleZhCn'
  },
  {
    title: t.columns.responsibility,
    dataIndex: 'responsibility',
    key: 'responsibility',
    width: 500
  },
  {
    title: contentLanguageLabel('responsibility', 'zh-HK'),
    dataIndex: 'responsibilityZhHk',
    key: 'responsibilityZhHk',
    width: 500
  },
  {
    title: contentLanguageLabel('responsibility', 'zh-CN'),
    dataIndex: 'responsibilityZhCn',
    key: 'responsibilityZhCn',
    width: 500
  }
]
