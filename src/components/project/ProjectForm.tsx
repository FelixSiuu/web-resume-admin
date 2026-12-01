'use client'

import { useEffect, useRef } from 'react'
import { Button, Card, Form, Input, Space, Switch, message } from 'antd'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { useRouter } from 'next/navigation'
import { useProjectDetailQuery, useProjectMutations } from '@/hooks/useProjectsHooks'
import { ProjectDto } from '@/services/myInfo.service'
import ProjectCover from '@/components/project/ProjectCover'
import { heroFollowUp, projectImageFrom, type CoverDraft } from '@/utils/projectImage'

type ProjectFormProps = {
  mode: 'add' | 'edit'
  slug?: string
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
}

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
  const coverDraft = useRef<CoverDraft>({ file: null, caption: '', removeSaved: false })
  const savedCover = mode === 'edit' ? projectImageFrom(detail?.heroImage, detail?.name || 'Project cover') : null

  useEffect(() => {
    if (mode !== 'edit' || !detail) return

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
      stacks: (detail.stacks ?? []).map((stackName) => ({
        stackName
      }))
    })
  }, [detail, form, mode])

  const handleSubmit = async (values: ProjectFormValues) => {
    const postBody: ProjectDto = {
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
      stacks: (values.stacks || [])
        .filter((item) => item.stackName && item.stackName.trim().length > 0)
        .map((item) => ({
          stackName: item.stackName.trim()
        }))
    }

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
      savedCaption: savedImage?.caption ?? null
    })

    try {
      if (followUp.kind === 'upload') {
        const uploadedMessage = await uploadHeroImage({
          slug: followUp.slug,
          file: followUp.file,
          caption: followUp.caption
        })
        messageApi.success(uploadedMessage || savedLabel)
      } else if (followUp.kind === 'delete') {
        const deletedMessage = await deleteHeroImage(followUp.slug)
        messageApi.success(deletedMessage || savedLabel)
      } else if (followUp.kind === 'caption') {
        const captionMessage = await updateHeroCaption({ slug: followUp.slug, caption: followUp.caption })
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
            stacks: [{ stackName: '' }]
          }}
          onFinish={handleSubmit}
        >
          <ProjectCover
            disabled={confirmLoading}
            imageUrl={savedCover?.url}
            imageAlt={savedCover ? (detail?.heroImage?.caption ?? '') : undefined}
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
          <Form.Item label="Name" name="name" rules={[{ required: true, message: 'Please input name!' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Value" name="value" rules={[{ required: true, message: 'Please input value!' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Summary" name="summary" rules={[{ required: true, message: 'Please input summary!' }]}>
            <Input.TextArea autoSize={{ minRows: 3 }} />
          </Form.Item>
          <Form.Item label="Featured" name="featured" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Form.Item label="Role" name="role">
            <Input />
          </Form.Item>
          <Form.Item label="Duration" name="duration">
            <Input />
          </Form.Item>
          <Form.Item label="Challenge" name="challenge">
            <Input.TextArea autoSize={{ minRows: 2 }} />
          </Form.Item>
          <Form.Item label="Solution" name="solution">
            <Input.TextArea autoSize={{ minRows: 2 }} />
          </Form.Item>
          <Form.Item label="Impact" name="impact">
            <Input.TextArea autoSize={{ minRows: 2 }} />
          </Form.Item>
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
