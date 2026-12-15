import { utils } from '@/utils'
import { Button, Popconfirm, Space } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { QuestionCircleOutlined } from '@ant-design/icons'

interface ColumnActions<T> {
  onEdit: (record: T) => void
  onDelete: (record: T) => void
}

export const getWorkingExperienceColumns = <T extends WorkingExperience>(actions: ColumnActions<T>): ColumnsType<T> => [
  // {
  //   title: 'id',
  //   dataIndex: 'id',
  //   key: 'id'
  // },
  {
    title: 'start date',
    dataIndex: 'startDate',
    key: 'startDate'
  },
  {
    title: 'end date',
    dataIndex: 'endDate',
    key: 'endDate'
  },
  {
    title: 'job title',
    dataIndex: 'jobTitle',
    key: 'jobTitle'
  },
  {
    title: 'job title zh-HK',
    dataIndex: 'jobTitleZhHk',
    key: 'jobTitleZhHk'
  },
  {
    title: 'job title zh-CN',
    dataIndex: 'jobTitleZhCn',
    key: 'jobTitleZhCn'
  },
  {
    title: 'company',
    dataIndex: 'company',
    key: 'company'
  },
  {
    title: 'company zh-HK',
    dataIndex: 'companyZhHk',
    key: 'companyZhHk'
  },
  {
    title: 'company zh-CN',
    dataIndex: 'companyZhCn',
    key: 'companyZhCn'
  },
  {
    title: 'location',
    dataIndex: 'location',
    key: 'location'
  },
  {
    title: 'location zh-HK',
    dataIndex: 'locationZhHk',
    key: 'locationZhHk'
  },
  {
    title: 'location zh-CN',
    dataIndex: 'locationZhCn',
    key: 'locationZhCn'
  },
  {
    title: 'create time',
    dataIndex: 'createTime',
    key: 'createTime',
    render: (_, record) => {
      return <>{utils.formatDateString(record.createTime)}</>
    }
  },
  {
    title: 'update time',
    dataIndex: 'updateTime',
    key: 'updateTime',
    render: (_, record) => {
      return <>{utils.formatDateString(record.updateTime)}</>
    }
  },
  {
    fixed: 'right',
    title: 'action',
    key: 'action',
    render: (_, record) => (
      <Space>
        <Button type="link" onClick={() => actions.onEdit(record)}>
          edit
        </Button>

        <Popconfirm title="Delete the data" onConfirm={() => actions.onDelete(record)} description="Are you sure to delete?" icon={<QuestionCircleOutlined style={{ color: 'red' }} />}>
          <Button type="link" danger>
            delete
          </Button>
        </Popconfirm>
      </Space>
    )
  }
]

export const getSubTableColumns = <T extends KeyResponsibility>(): ColumnsType<T> => [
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
    title: 'title',
    dataIndex: 'title',
    key: 'title'
  },
  {
    title: 'title zh-HK',
    dataIndex: 'titleZhHk',
    key: 'titleZhHk'
  },
  {
    title: 'title zh-CN',
    dataIndex: 'titleZhCn',
    key: 'titleZhCn'
  },
  {
    title: 'responsibility',
    dataIndex: 'responsibility',
    key: 'responsibility',
    width: 500
  },
  {
    title: 'responsibility zh-HK',
    dataIndex: 'responsibilityZhHk',
    key: 'responsibilityZhHk',
    width: 500
  },
  {
    title: 'responsibility zh-CN',
    dataIndex: 'responsibilityZhCn',
    key: 'responsibilityZhCn',
    width: 500
  }
]
