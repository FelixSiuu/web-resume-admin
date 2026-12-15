'use client'

import { useEffect, useRef } from 'react'
import { Button, Card, Form, Input, Space, Switch, message } from 'antd'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { useRouter } from 'next/navigation'
import { useProjectDetailQuery, useProjectMutations } from '@/hooks/useProjectsHooks'
import { ProjectDto } from '@/services/myInfo.service'
import ProjectCover from '@/components/project/ProjectCover'
import { heroFollowUp, projectImageFrom, type CoverDraft } from '@/utils/projectImage'
import { withLanguageFields } from '@/utils/localizedFields'

type ProjectFormProps = {
  mode: 'add' | 'edit'
  slug?: string
}

const PROJECT_LANGUAGE_FIELDS = [
  'nameZhHk',
  'nameZhCn',
  'valueZhHk',
  'valueZhCn',
  'summaryZhHk',
  'summaryZhCn',
  'roleZhHk',
  'roleZhCn',
  'durationZhHk',
  'durationZhCn',
  'challengeZhHk',
  'challengeZhCn',
  'solutionZhHk',
  'solutionZhCn',
  'impactZhHk',
  'impactZhCn'
] as const

type ProjectLanguageField = (typeof PROJECT_LANGUAGE_FIELDS)[number]

type ProjectTextFieldName = 'name' | 'value' | 'summary' | 'role' | 'duration' | 'challenge' | 'solution' | 'impact'

const projectTextFields: Array<{
  name: ProjectTextFieldName
  label: string
  requiredMessage?: string
  minRows?: number
}> = [
  { name: 'name', label: 'Name', requiredMessage: 'Please input name!' },
  { name: 'value', label: 'Value', requiredMessage: 'Please input value!' },
  { name: 'summary', label: 'Summary', requiredMessage: 'Please input summary!', minRows: 3 },
  { name: 'role', label: 'Role' },
  { name: 'duration', label: 'Duration' },
  { name: 'challenge', label: 'Challenge', minRows: 2 },
  { name: 'solution', label: 'Solution', minRows: 2 },
  { name: 'impact', label: 'Impact', minRows: 2 }
]

const emptyLanguageValues: Record<ProjectLanguageField, string> = {
  nameZhHk: '',
  nameZhCn: '',
  valueZhHk: '',
  valueZhCn: '',
  summaryZhHk: '',
  summaryZhCn: '',
  roleZhHk: '',
  roleZhCn: '',
  durationZhHk: '',
  durationZhCn: '',
  challengeZhHk: '',
  challengeZhCn: '',
  solutionZhHk: '',
  solutionZhCn: '',
  impactZhHk: '',
  impactZhCn: ''
}

type ProjectFormValues = {
  slug: string
  name: string
  value: string
  summary: string
  featured: boolean
  role?: string
  duration?: string
  challenge?: string
  solution?: string
  impact?: string
  liveUrl?: string
  repoUrl?: string
  stacks: Array<{
    stackName: string
  }>
} & Record<ProjectLanguageField, string>

const toNullable = (value?: string): string | null => {
  if (!value) return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export default function ProjectForm({ mode, slug }: ProjectFormProps) {
  const router = useRouter()
  const [form] = Form.useForm<ProjectFormValues>()
  const [messageApi, contextHolder] = message.useMessage()
  const { detail, isLoadingDetail } = useProjectDetailQuery(slug)
  const { addProject, editProject, uploadHeroImage, deleteHeroImage, updateHeroCaption, confirmLoading } = useProjectMutations()
  const coverDraft = useRef<CoverDraft>({ file: null, caption: '', captionZhHk: '', captionZhCn: '', removeSaved: false })
  const savedCover = mode === 'edit' ? projectImageFrom(detail?.heroImage, detail?.name || 'Project cover') : null

  useEffect(() => {
    if (mode !== 'edit' || !detail) return

    const languageValues = Object.fromEntries(PROJECT_LANGUAGE_FIELDS.map((key) => [key, detail[key] ?? ''])) as Record<ProjectLanguageField, string>

    form.setFieldsValue({
      slug: detail.slug,
      name: detail.name,
      value: detail.value,
      summary: detail.summary,
      featured: detail.featured,
      role: detail.role ?? '',
      duration: detail.duration ?? '',
      challenge: detail.challenge ?? '',
      solution: detail.solution ?? '',
      impact: detail.impact ?? '',
      liveUrl: detail.liveUrl ?? '',
      repoUrl: detail.repoUrl ?? '',
      ...languageValues,
      stacks: (detail.stacks ?? []).map((stackName) => ({
        stackName
      }))
    })
  }, [detail, form, mode])

  const handleSubmit = async (values: ProjectFormValues) => {
    const languageBody = Object.fromEntries(PROJECT_LANGUAGE_FIELDS.map((key) => [key, toNullable(values[key])])) as Pick<ProjectDto, ProjectLanguageField>
    const loadedLanguages = detail
      ? (Object.fromEntries(PROJECT_LANGUAGE_FIELDS.map((key) => [key, detail[key] ?? null])) as Pick<ProjectDto, ProjectLanguageField>)
      : undefined
    const edited: ProjectDto = {
      slug: values.slug.trim(),
      name: values.name.trim(),
      value: values.value.trim(),
      summary: values.summary.trim(),
      featured: values.featured,
      role: toNullable(values.role),
      duration: toNullable(values.duration),
      challenge: toNullable(values.challenge),
      solution: toNullable(values.solution),
      impact: toNullable(values.impact),
      liveUrl: toNullable(values.liveUrl),
      repoUrl: toNullable(values.repoUrl),
      ...languageBody,
      stacks: (values.stacks || [])
        .filter((item) => item.stackName && item.stackName.trim().length > 0)
        .map((item) => ({
          stackName: item.stackName.trim()
        }))
    }
    const postBody = withLanguageFields(loadedLanguages, edited, PROJECT_LANGUAGE_FIELDS)

    const savedLabel = mode === 'add' ? 'Add success!!' : 'Edit success!!'

    try {
      if (mode === 'add') {
        await addProject(postBody)
      } else {
        if (!slug) throw new Error('Missing project slug')
        await editProject({ slug, postBody })
      }
    } catch (error) {
      if (error instanceof Error && error.message) messageApi.error(error.message)
      return
    }

    const savedImage = mode === 'edit' ? detail?.heroImage : null
    const followUp = heroFollowUp({
      slug: postBody.slug,
      ...coverDraft.current,
      hasSavedCover: projectImageFrom(savedImage, '') !== null,
      savedCaption: savedImage?.caption ?? null,
      savedCaptionZhHk: savedImage?.captionZhHk ?? null,
      savedCaptionZhCn: savedImage?.captionZhCn ?? null
    })

    try {
      if (followUp.kind === 'upload') {
        const uploadedMessage = await uploadHeroImage(
          followUp.image ? { slug: followUp.slug, file: followUp.file, image: followUp.image } : { slug: followUp.slug, file: followUp.file }
        )
        messageApi.success(uploadedMessage || savedLabel)
      } else if (followUp.kind === 'delete') {
        const deletedMessage = await deleteHeroImage(followUp.slug)
        messageApi.success(deletedMessage || savedLabel)
      } else if (followUp.kind === 'caption') {
        const captionMessage = await updateHeroCaption({ slug: followUp.slug, image: followUp.image })
        messageApi.success(captionMessage || savedLabel)
      } else {
        messageApi.success(savedLabel)
      }
      router.push('/overview/projects')
    } catch (error) {
      if (error instanceof Error && error.message) messageApi.error(error.message)
      const slugChanged = mode === 'edit' && postBody.slug !== slug
      if (mode === 'add' || slugChanged) {
        router.push(`/overview/projects/${postBody.slug}`)
      }
    }
  }

  return (
    <section>
      {contextHolder}
      <Card loading={mode === 'edit' && isLoadingDetail}>
        <Form<ProjectFormValues>
          form={form}
          layout="vertical"
          disabled={confirmLoading}
          initialValues={{
            featured: false,
            stacks: [{ stackName: '' }],
            ...emptyLanguageValues
          }}
          onFinish={handleSubmit}
        >
          <ProjectCover
            disabled={confirmLoading}
            imageUrl={savedCover?.url}
            imageAlt={savedCover ? (detail?.heroImage?.caption ?? '') : undefined}
            savedCaptionZhHk={savedCover ? (detail?.heroImage?.captionZhHk ?? '') : undefined}
            savedCaptionZhCn={savedCover ? (detail?.heroImage?.captionZhCn ?? '') : undefined}
            saveLabel={mode === 'add' ? 'Create Project' : 'Save Project'}
            onDraftChange={(draft) => {
              coverDraft.current = draft
            }}
          />
          <Form.Item
            label="Slug"
            name="slug"
            rules={[
              { required: true, message: 'Please input slug!' },
              {
                pattern: /^[a-zA-Z0-9_-]+$/,
                message: 'Slug can only contain letters, numbers, underscores, or hyphens'
              }
            ]}
          >
            <Input placeholder="e.g. my-project_1" />
          </Form.Item>
          {projectTextFields.map((field) => {
            const languages: Array<{ name: ProjectLanguageField; label: string }> = [
              { name: `${field.name}ZhHk` as ProjectLanguageField, label: `${field.label} zh-HK` },
              { name: `${field.name}ZhCn` as ProjectLanguageField, label: `${field.label} zh-CN` }
            ]
            return (
              <div key={field.name}>
                <Form.Item label={field.label} name={field.name} rules={field.requiredMessage ? [{ required: true, message: field.requiredMessage }] : undefined}>
                  {field.minRows ? <Input.TextArea autoSize={{ minRows: field.minRows }} /> : <Input />}
                </Form.Item>
                {languages.map((languageField) => (
                  <Form.Item key={languageField.name} label={languageField.label} name={languageField.name}>
                    {field.minRows ? <Input.TextArea autoSize={{ minRows: field.minRows }} /> : <Input />}
                  </Form.Item>
                ))}
                {field.name === 'summary' ? (
                  <Form.Item label="Featured" name="featured" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                ) : null}
              </div>
            )
          })}
          <Form.Item label="Live URL" name="liveUrl" rules={[{ type: 'url', warningOnly: true, message: 'Please input valid URL' }]}>
            <Input placeholder="https://..." />
          </Form.Item>
          <Form.Item label="Repo URL" name="repoUrl" rules={[{ type: 'url', warningOnly: true, message: 'Please input valid URL' }]}>
            <Input placeholder="https://..." />
          </Form.Item>

          <Form.List name="stacks">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} align="start" className="mb-3 flex">
                    <Form.Item {...restField} label="Stack Name" name={[name, 'stackName']} rules={[{ required: true, message: 'Please input stack name!' }]}>
                      <Input />
                    </Form.Item>
                    <Button danger type="text" icon={<MinusCircleOutlined />} onClick={() => remove(name)} className="mt-7.5">
                      Remove
                    </Button>
                  </Space>
                ))}

                <Form.Item>
                  <Button type="dashed" onClick={() => add({ stackName: '' })} icon={<PlusOutlined />}>
                    Add stack
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <Form.Item className="mb-0 flex justify-end gap-2">
            <Button htmlType="button" className="mr-4" onClick={() => router.push('/overview/projects')}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" loading={confirmLoading}>
              {mode === 'add' ? 'Create Project' : 'Save Project'}
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </section>
  )
}
