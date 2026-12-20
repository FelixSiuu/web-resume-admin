'use client'

import { useState } from 'react'
import { Button, message, Table } from 'antd'
import { getWorkingExperienceColumns, getSubTableColumns } from './getByActionColumns'
import useExperienceHooks from '@/hooks/useExperienceHooks'
import EditModal from './editModal'
import { useI18n } from '@/i18n/useI18n'
import { withLanguageFields } from '@/utils/localizedFields'

const WORKING_LANGUAGE_FIELDS = ['jobTitleZhHk', 'jobTitleZhCn', 'companyZhHk', 'companyZhCn', 'locationZhHk', 'locationZhCn'] as const
const RESPONSIBILITY_LANGUAGE_FIELDS = ['titleZhHk', 'titleZhCn', 'responsibilityZhHk', 'responsibilityZhCn'] as const

const editColumns = [
  {
    name: 'startDate'
  },
  {
    name: 'endDate',
    require: false
  },
  {
    name: 'jobTitle'
  },
  {
    name: 'jobTitleZhHk',
    require: false
  },
  {
    name: 'jobTitleZhCn',
    require: false
  },
  {
    name: 'company'
  },
  {
    name: 'companyZhHk',
    require: false
  },
  {
    name: 'companyZhCn',
    require: false
  },
  {
    name: 'location'
  },
  {
    name: 'locationZhHk',
    require: false
  },
  {
    name: 'locationZhCn',
    require: false
  },
  {
    name: 'keyResponsibilities',
    expandable: true
  }
]

export default function WorkingExperience() {
  const { t, localizeKnown } = useI18n()
  const [messageApi, contextHolder] = message.useMessage()
  const { data, confirmLoading, isLoading, deleteWorkingExp, editWorkingExp, addWorkingExp } = useExperienceHooks()

  const [modalOpen, setModalOpen] = useState(false)
  const [editItemId, setEditItemId] = useState<null | WorkingExperience['id']>(null)

  const editData = data.find((item) => item.id === editItemId)

  const handleDelete = async (id: number) => {
    messageApi.open({
      type: 'loading',
      content: t.working.deleteInProgress,
      duration: 0
    })

    try {
      await deleteWorkingExp(id)
      messageApi.destroy()
      messageApi.open({
        type: 'success',
        content: t.common.deleteSuccess
      })
    } catch (error) {
      messageApi.destroy()
      if (error instanceof Error) {
        messageApi.error(localizeKnown(error.message))
      }
    }
  }

  const handleSave = async (newValues: WorkingExperience) => {
    const isAddMode = !editItemId
    const keyResponsibilities = (newValues.keyResponsibilities ?? []).map((item) => {
      const previous = editData?.keyResponsibilities?.find((row) => item.id != null && row.id === item.id)
      return withLanguageFields(previous, item, RESPONSIBILITY_LANGUAGE_FIELDS)
    })
    const postBody = withLanguageFields(editData, { ...newValues, keyResponsibilities }, WORKING_LANGUAGE_FIELDS)

    try {
      switch (true) {
        case isAddMode: {
          await addWorkingExp(postBody)
          messageApi.success(t.working.addSuccess)
          break
        }
        case !isAddMode: {
          await editWorkingExp({
            id: editItemId,
            postBody
          })
          messageApi.success(t.working.editSuccess)
          break
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        messageApi.error(localizeKnown(error.message))
      }
    } finally {
      setModalOpen(false)
    }
  }

  const handleCancel = () => {
    setEditItemId(null)
    setModalOpen(false)
  }

  const columns = getWorkingExperienceColumns({
    onEdit: (record) => {
      setModalOpen(true)
      setEditItemId(record.id)
    },
    onDelete: (record) => {
      handleDelete(record.id)
    }
  }, t)

  const expandedRowRender = (record: WorkingExperience) => (
    <Table<KeyResponsibility> columns={getSubTableColumns(t)} dataSource={record.keyResponsibilities ?? []} rowKey={'id'} pagination={false} scroll={{ x: 'max-content' }} />
  )

  return (
    <section>
      {contextHolder}

      <Table<WorkingExperience> expandable={{ expandedRowRender, defaultExpandedRowKeys: ['0'], fixed: 'left' }} loading={isLoading} dataSource={data} columns={columns} rowKey={'id'} scroll={{ x: 'max-content' }} />

      <Button type="primary" className="mt-3" onClick={() => setModalOpen(true)}>
        {t.working.add}
      </Button>

      {modalOpen && <EditModal title={editData ? t.working.editTitle : t.working.addTitle} isOpen={modalOpen} confirmLoading={confirmLoading} editData={editData} editColumns={editColumns} onSave={handleSave} onClose={handleCancel} />}
    </section>
  )
}
