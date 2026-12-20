'use client'

import { Button, Form, Input, Modal } from 'antd'
import { DeleteOutlined } from '@ant-design/icons'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'
import { contentLanguageLabel } from '@/i18n/locale'
import type { Messages } from '@/i18n/messages'

const LANGUAGE_FIELD_LABELS: Record<string, string> = {
  jobTitleZhHk: contentLanguageLabel('job title', 'zh-HK'),
  jobTitleZhCn: contentLanguageLabel('job title', 'zh-CN'),
  companyZhHk: contentLanguageLabel('company', 'zh-HK'),
  companyZhCn: contentLanguageLabel('company', 'zh-CN'),
  locationZhHk: contentLanguageLabel('location', 'zh-HK'),
  locationZhCn: contentLanguageLabel('location', 'zh-CN'),
  titleZhHk: contentLanguageLabel('title', 'zh-HK'),
  titleZhCn: contentLanguageLabel('title', 'zh-CN'),
  responsibilityZhHk: contentLanguageLabel('responsibility', 'zh-HK'),
  responsibilityZhCn: contentLanguageLabel('responsibility', 'zh-CN')
}

const ENGLISH_CONTENT_FIELD_LABELS: Record<string, string> = {
  jobTitle: 'job title',
  company: 'company',
  location: 'location',
  title: 'title',
  responsibility: 'responsibility'
}

const fieldLabel = (name: string, t: Messages) => {
  if (name in LANGUAGE_FIELD_LABELS) return LANGUAGE_FIELD_LABELS[name]
  if (name in ENGLISH_CONTENT_FIELD_LABELS) return ENGLISH_CONTENT_FIELD_LABELS[name]
  return name in t.working.fields ? t.working.fields[name as keyof Messages['working']['fields']] : name
}

interface EditModal<T> {
  title: string
  isOpen: boolean
  confirmLoading: boolean
  editColumns: { name: string; require?: boolean; expandable?: boolean }[]
  editData: T | undefined | null
  onClose: () => void
  onSave: (values: T) => Promise<void>
}

export default function EditModal<T>({ title, isOpen, confirmLoading, editColumns, editData, onClose, onSave }: EditModal<T>) {
  const { t } = useI18n()
  const [form] = Form.useForm()

  const handleOk = async () => {
    try {
      const values: T = await form.validateFields()
      onSave(values)
    } catch (error) {
      console.error('表單驗證失敗:', error)
    }
  }

  return (
    <Modal
      title={title}
      open={isOpen}
      // Same width as the project cover crop modal (ProjectCover modalWidth).
      width="min(880px, calc(100vw - 48px))"
      confirmLoading={confirmLoading}
      okText={t.common.ok}
      cancelText={t.common.cancel}
      onOk={handleOk}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form form={form} disabled={confirmLoading} initialValues={editData ?? undefined} layout="vertical" autoComplete="off" name="edit_form">
        {editColumns.map((item) => {
          if (item.expandable) {
            return (
              <Form.Item label={fieldLabel(item.name, t)} layout="vertical" key={item.name}>
                <Form.List name={item.name}>
                  {(fields, { add, remove }) => (
                    <>
                      {fields.map(({ key, name, ...restField }) => (
                        <div key={key} className="grid grid-cols-[1fr_40px] gap-x-4 mb-4 items-center">
                          <Form.Item {...restField} name={[name, 'title']} label={fieldLabel('title', t)} rules={[{ required: false, message: fill(t.working.missing, { name: fieldLabel('title', t) }) }]}>
                            <Input />
                          </Form.Item>

                          <Form.Item {...restField} name={[name, 'titleZhHk']} label={fieldLabel('titleZhHk', t)} rules={[{ required: false, message: fill(t.working.missing, { name: fieldLabel('titleZhHk', t) }) }]}>
                            <Input />
                          </Form.Item>

                          <Form.Item {...restField} name={[name, 'titleZhCn']} label={fieldLabel('titleZhCn', t)} rules={[{ required: false, message: fill(t.working.missing, { name: fieldLabel('titleZhCn', t) }) }]}>
                            <Input />
                          </Form.Item>

                          <Form.Item {...restField} name={[name, 'responsibility']} label={fieldLabel('responsibility', t)} rules={[{ required: true, message: fill(t.working.missing, { name: fieldLabel('responsibility', t) }) }]}>
                            <Input.TextArea autoSize={{ minRows: 2 }} />
                          </Form.Item>

                          <Form.Item {...restField} name={[name, 'responsibilityZhHk']} label={fieldLabel('responsibilityZhHk', t)} rules={[{ required: false, message: fill(t.working.missing, { name: fieldLabel('responsibilityZhHk', t) }) }]}>
                            <Input.TextArea autoSize={{ minRows: 2 }} />
                          </Form.Item>

                          <Form.Item {...restField} name={[name, 'responsibilityZhCn']} label={fieldLabel('responsibilityZhCn', t)} rules={[{ required: false, message: fill(t.working.missing, { name: fieldLabel('responsibilityZhCn', t) }) }]}>
                            <Input.TextArea autoSize={{ minRows: 2 }} />
                          </Form.Item>

                          <div
                            className="items-center justify-center h-full flex"
                            style={{
                              gridColumn: '2',
                              gridRow: '1 / span 6'
                            }}
                          >
                            <DeleteOutlined className="text-red-500 cursor-pointer text-xl hover:text-red-700 transitions-colors" onClick={() => remove(name)} />
                          </div>
                        </div>
                      ))}

                      <Button type="dashed" onClick={() => add()} block style={{ marginTop: '8px' }}>
                        {t.working.addResponsibility}
                      </Button>
                    </>
                  )}
                </Form.List>
              </Form.Item>
            )
          }

          return (
            <Form.Item key={item.name} name={item.name} layout="vertical" label={fieldLabel(item.name, t)} rules={[{ required: item.require ?? true, message: fill(t.working.missing, { name: fieldLabel(item.name, t) }) }]}>
              <Input />
            </Form.Item>
          )
        })}
      </Form>
    </Modal>
  )
}
