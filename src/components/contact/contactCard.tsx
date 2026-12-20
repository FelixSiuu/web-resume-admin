'use client'

import { useEffect } from 'react'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { Avatar, Button, Card, Checkbox, Divider, Form, Input, Popconfirm, Select, Space, Upload, message } from 'antd'
import { useI18n } from '@/i18n/useI18n'
import { contentLanguageLabel } from '@/i18n/locale'
import useContactHooks from '@/hooks/useContactHooks'
import useAvatarHooks from '@/hooks/useAvatarHooks'
import type { ContactDto } from '@/services/myInfo.service'
import { cropAvatarToSquare, validateAvatarFile } from '@/utils/avatar'
import { withLanguageFields } from '@/utils/localizedFields'

const socialPlatformOptions: Array<{ label: string; value: SocialLinkPlatform }> = [
  { label: 'GitHub', value: 'github' },
  { label: 'LinkedIn', value: 'linkedin' }
]

type SocialLinkFormItem = {
  key: SocialLinkPlatform
  url: string
  isPublic: boolean
}

type ContactLanguageFieldKey = 'titleZhHk' | 'titleZhCn' | 'addressZhHk' | 'addressZhCn'

const CONTACT_LANGUAGE_FIELDS = ['titleZhHk', 'titleZhCn', 'addressZhHk', 'addressZhCn'] as const satisfies readonly ContactLanguageFieldKey[]

type ContactFormValues = {
  displayName: string
  title: string
  titleZhHk: string
  titleZhCn: string
  email: string
  phone: string
  address: string
  addressZhHk: string
  addressZhCn: string
  publicMap: Record<string, boolean>
  socialLinks: SocialLinkFormItem[]
}

const fixedFields: Array<{
  key: keyof Pick<ContactFormValues, 'displayName' | 'title' | 'email' | 'phone' | 'address'>
  label: string
  required?: boolean
  isTextArea?: boolean
  languages?: Array<{ key: ContactLanguageFieldKey; label: string }>
}> = [
  { key: 'displayName', label: 'Display Name' },
  {
    key: 'title',
    label: 'Title',
    languages: [
      { key: 'titleZhHk', label: contentLanguageLabel('Title', 'zh-HK') },
      { key: 'titleZhCn', label: contentLanguageLabel('Title', 'zh-CN') }
    ]
  },
  { key: 'email', label: 'Email', required: true },
  { key: 'phone', label: 'Phone' },
  {
    key: 'address',
    label: 'Address',
    isTextArea: true,
    languages: [
      { key: 'addressZhHk', label: contentLanguageLabel('Address', 'zh-HK') },
      { key: 'addressZhCn', label: contentLanguageLabel('Address', 'zh-CN') }
    ]
  }
]

const getDefaultFormValues = (): ContactFormValues => ({
  displayName: '',
  title: '',
  titleZhHk: '',
  titleZhCn: '',
  email: '',
  phone: '',
  address: '',
  addressZhHk: '',
  addressZhCn: '',
  publicMap: {
    displayName: false,
    title: false,
    email: false,
    phone: false,
    address: false
  },
  socialLinks: []
})

const toFormValues = (contact?: Contact): ContactFormValues => {
  if (!contact) return getDefaultFormValues()

  const defaultValues = getDefaultFormValues()
  const socialLinks = Object.entries(contact.socialLinks || {})
    .filter(([key]) => key === 'github' || key === 'linkedin')
    .map(([key, url]) => ({
      key: key as SocialLinkPlatform,
      url,
      isPublic: Boolean(contact.publicMap?.[key])
    }))

  return {
    displayName: contact.displayName || '',
    title: contact.title || '',
    titleZhHk: contact.titleZhHk || '',
    titleZhCn: contact.titleZhCn || '',
    email: contact.email || '',
    phone: contact.phone || '',
    address: contact.address || '',
    addressZhHk: contact.addressZhHk || '',
    addressZhCn: contact.addressZhCn || '',
    publicMap: {
      ...defaultValues.publicMap,
      ...contact.publicMap
    },
    socialLinks
  }
}

const toNullable = (value: string) => {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

const isValidHttpUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export default function ContactCard() {
  const { t, localizeKnown } = useI18n()
  const [messageApi, contextHolder] = message.useMessage()
  const [form] = Form.useForm<ContactFormValues>()
  const { data, isLoading, updateContact, isUpdateLoading } = useContactHooks()
  const { avatarPreview, uploadAvatar, isUploadingAvatar, removeAvatar, isRemovingAvatar, isAvatarLoading } = useAvatarHooks()

  useEffect(() => {
    form.setFieldsValue(toFormValues(data))
  }, [data, form])

  const handleSave = async (values: ContactFormValues) => {
    const socialLinkItems = values.socialLinks
      .map((item) => ({
        key: item.key,
        url: item.url.trim(),
        isPublic: item.isPublic
      }))
      .filter((item) => item.key && item.url)

    const socialLinks: SocialLinks | null = socialLinkItems.length ? Object.fromEntries(socialLinkItems.map((item) => [item.key, item.url])) : null

    const socialPublicMap: PublicMap = Object.fromEntries(socialLinkItems.map((item) => [item.key, item.isPublic]))

    const edited: ContactDto = {
      displayName: toNullable(values.displayName),
      title: toNullable(values.title),
      titleZhHk: toNullable(values.titleZhHk),
      titleZhCn: toNullable(values.titleZhCn),
      email: values.email.trim(),
      phone: toNullable(values.phone),
      address: toNullable(values.address),
      addressZhHk: toNullable(values.addressZhHk),
      addressZhCn: toNullable(values.addressZhCn),
      socialLinks,
      publicMap: {
        displayName: Boolean(values.publicMap.displayName),
        title: Boolean(values.publicMap.title),
        email: Boolean(values.publicMap.email),
        phone: Boolean(values.publicMap.phone),
        address: Boolean(values.publicMap.address),
        ...socialPublicMap
      }
    }
    const postBody = withLanguageFields(data, edited, CONTACT_LANGUAGE_FIELDS)

    try {
      await updateContact(postBody)
      messageApi.success(t.contact.updated)
    } catch (error) {
      if (error instanceof Error) {
        messageApi.error(localizeKnown(error.message))
      }
    }
  }

  const handleBeforeUpload = async (file: File) => {
    const { isValid, errorMessage } = validateAvatarFile(file)
    if (!isValid) {
      messageApi.error(localizeKnown(errorMessage || t.contact.invalidAvatar))
      return Upload.LIST_IGNORE
    }
    return true
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleAvatarUpload = async (options: any) => {
    const avatarFile = options.file as File

    try {
      const croppedFile = await cropAvatarToSquare(avatarFile)
      await uploadAvatar(croppedFile)
      messageApi.success(t.contact.avatarUploaded)
      options.onSuccess?.({}, new XMLHttpRequest())
    } catch (error) {
      const messageText = error instanceof Error ? localizeKnown(error.message) : t.contact.avatarUploadFailed
      messageApi.error(messageText)
      options.onError?.(new Error(messageText))
    }
  }

  const handleRemoveAvatar = async () => {
    try {
      await removeAvatar()
      messageApi.success(t.contact.avatarRemoved)
    } catch (error) {
      if (error instanceof Error) {
        messageApi.error(localizeKnown(error.message))
      }
    }
  }

  const avatarActionLoading = isUploadingAvatar || isRemovingAvatar || isAvatarLoading

  return (
    <section>
      {contextHolder}

      <Card loading={isLoading}>
        <div className="mb-6">
          <h3 className="text-lg font-medium mb-4">{t.contact.avatar}</h3>

          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            {avatarPreview ? <img src={avatarPreview} alt={t.contact.avatarPreview} className="h-24 w-24 rounded-full object-cover border border-gray-200" /> : <Avatar size={96}>{t.contact.emptyAvatar}</Avatar>}

            <div className="flex flex-wrap items-center gap-3">
              <Upload accept=".jpg,.jpeg,.png,image/jpeg,image/png" showUploadList={false} beforeUpload={handleBeforeUpload} customRequest={handleAvatarUpload} disabled={avatarActionLoading}>
                <Button type="primary" loading={isUploadingAvatar}>
                  {t.contact.uploadAvatar}
                </Button>
              </Upload>

              {avatarPreview && (
                <Popconfirm title={t.contact.removeAvatarConfirm} onConfirm={handleRemoveAvatar} okText={t.common.ok} cancelText={t.common.cancel} okButtonProps={{ loading: isRemovingAvatar }}>
                  <Button danger loading={isRemovingAvatar}>
                    {t.contact.removeAvatar}
                  </Button>
                </Popconfirm>
              )}
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-500">{t.contact.avatarHint}</p>
        </div>

        <Divider />

        <Form<ContactFormValues> form={form} layout="vertical" initialValues={getDefaultFormValues()} onFinish={handleSave} disabled={isUpdateLoading}>
          {fixedFields.map((field) => (
            <div key={field.key}>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] md:items-center md:gap-4">
                <Form.Item
                  label={
                    field.key === 'displayName'
                      ? t.contact.displayName
                      : field.key === 'title'
                        ? t.contact.title
                        : field.key === 'email'
                          ? t.contact.email
                          : field.key === 'phone'
                            ? t.contact.phone
                            : t.contact.address
                  }
                  name={field.key}
                  rules={field.key === 'email' ? [{ type: 'email', message: t.contact.emailInvalid }] : undefined}
                >
                  {field.isTextArea ? <Input.TextArea autoSize={{ minRows: 2 }} /> : <Input />}
                </Form.Item>

                <Form.Item name={['publicMap', field.key]} valuePropName="checked" className="mb-0!">
                  <Checkbox>{t.contact.public}</Checkbox>
                </Form.Item>
              </div>

              {field.languages?.map((languageField) => (
                <Form.Item key={languageField.key} label={languageField.label} name={languageField.key}>
                  {field.isTextArea ? <Input.TextArea autoSize={{ minRows: 2 }} /> : <Input />}
                </Form.Item>
              ))}
            </div>
          ))}

          <div className="mb-4">
            <h3 className="text-lg font-medium">{t.contact.socialLinks}</h3>
          </div>

          <Form.List name="socialLinks">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} className="mb-3 mr-3 flex" align="start">
                    <Form.Item
                      {...restField}
                      name={[name, 'key']}
                      label={t.contact.platform}
                      rules={[
                        { required: true, message: t.contact.platformRequired },
                        {
                          validator: async (_, value: string) => {
                            if (!value) return
                            if (value !== 'github' && value !== 'linkedin') {
                              throw new Error(t.contact.platformInvalid)
                            }

                            const socialLinks = form.getFieldValue('socialLinks') || []
                            const duplicateCount = socialLinks.filter((item: SocialLinkFormItem) => item.key === value).length

                            if (duplicateCount > 1) {
                              throw new Error(t.contact.platformUnique)
                            }
                          }
                        }
                      ]}
                    >
                      <Select options={socialPlatformOptions} placeholder={t.contact.selectPlatform} />
                    </Form.Item>

                    <Form.Item
                      {...restField}
                      name={[name, 'url']}
                      label={t.contact.url}
                      rules={[
                        { required: true, message: t.contact.urlRequired },
                        {
                          validator: async (_, value: string) => {
                            if (!value) return
                            if (!isValidHttpUrl(value.trim())) {
                              throw new Error(t.contact.urlInvalid)
                            }
                          }
                        }
                      ]}
                    >
                      <Input placeholder={t.project.urlPlaceholder} />
                    </Form.Item>

                    <Form.Item {...restField} name={[name, 'isPublic']} label={t.contact.public} valuePropName="checked">
                      <Checkbox />
                    </Form.Item>

                    <Button danger type="text" icon={<MinusCircleOutlined />} onClick={() => remove(name)} className="mt-7.5">
                      {t.common.remove}
                    </Button>
                  </Space>
                ))}

                <Form.Item>
                  <Button type="dashed" onClick={() => add({ key: 'github', url: '', isPublic: false })} icon={<PlusOutlined />}>
                    {t.contact.addSocial}
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <Form.Item className="mb-0 justify-center flex">
            <Button type="primary" htmlType="submit" size="large" className="mx-auto min-w-50" loading={isUpdateLoading}>
              {t.contact.save}
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </section>
  )
}
