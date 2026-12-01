'use client'

import { useEffect, useRef, useState } from 'react'
import { PictureOutlined } from '@ant-design/icons'
import { Button, Input, Popconfirm, Typography, Upload, message } from 'antd'
import type { UploadProps } from 'antd'
import ImgCrop from 'antd-img-crop'
import { COVER_ASPECT, prepareProjectCover, validateProjectCoverFile } from '@/utils/projectCover'
import type { CoverDraft } from '@/utils/projectImage'

const { Text } = Typography

type ProjectCoverProps = {
  disabled?: boolean
  /** Saved cover URL from `heroImage.url`. Null or blank keeps the placeholder. */
  imageUrl?: string | null
  /** Saved `heroImage.caption`, used as the image alt until the user edits it. */
  imageAlt?: string | null
  /** Label of the form submit button this hint points at. */
  saveLabel?: string
  onDraftChange?: (draft: CoverDraft) => void
}

const shownImageUrl = (localUrl: string | null, imageUrl: string | null | undefined, removed: boolean) => {
  if (localUrl) return localUrl
  if (removed || typeof imageUrl !== 'string') return null
  const trimmed = imageUrl.trim()
  return trimmed.length > 0 ? trimmed : null
}

export default function ProjectCover({ disabled, imageUrl, imageAlt, saveLabel = 'Save Project', onDraftChange }: ProjectCoverProps) {
  const [messageApi, contextHolder] = message.useMessage()
  const [caption, setCaption] = useState(imageAlt ?? '')
  const [captionFrom, setCaptionFrom] = useState(imageAlt)
  const [localUrl, setLocalUrl] = useState<string | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [removeSaved, setRemoveSaved] = useState(false)
  const [imageFrom, setImageFrom] = useState(imageUrl)
  const [preparing, setPreparing] = useState(false)
  const localUrlRef = useRef<string | null>(null)
  const allowPrepare = useRef(true)
  const onDraftChangeRef = useRef(onDraftChange)

  if (imageAlt !== captionFrom) {
    setCaptionFrom(imageAlt)
    setCaption(imageAlt ?? '')
  }

  if (imageUrl !== imageFrom) {
    setImageFrom(imageUrl)
    setRemoveSaved(false)
  }

  useEffect(() => {
    onDraftChangeRef.current = onDraftChange
  }, [onDraftChange])

  useEffect(() => {
    onDraftChangeRef.current?.({ file: pendingFile, caption, removeSaved })
  }, [pendingFile, caption, removeSaved])

  useEffect(() => {
    return () => {
      if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
    }
  }, [])

  const previewUrl = shownImageUrl(localUrl, imageUrl, removeSaved)
  const alt = caption.trim() || 'Project cover'
  const savedCaption = (imageAlt ?? '').trim()
  const captionPending = Boolean(previewUrl) && pendingFile === null && !removeSaved && caption.trim() !== savedCaption
  const pendingCoverChange = pendingFile !== null || removeSaved || captionPending

  const clearPendingFile = () => {
    if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
    localUrlRef.current = null
    setLocalUrl(null)
    setPendingFile(null)
  }

  const beforeCrop: UploadProps['beforeUpload'] = (file) => {
    const result = validateProjectCoverFile(file)
    allowPrepare.current = result.isValid
    if (!result.isValid) {
      void messageApi.error(result.errorMessage || 'This image cannot be used as a cover.')
      return false
    }
    return true
  }

  const beforeUpload: UploadProps['beforeUpload'] = async (file) => {
    if (!allowPrepare.current) return Upload.LIST_IGNORE

    setPreparing(true)
    try {
      const prepared = await prepareProjectCover(file)
      const nextUrl = URL.createObjectURL(prepared)
      if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
      localUrlRef.current = nextUrl
      setLocalUrl(nextUrl)
      setPendingFile(prepared)
      setRemoveSaved(false)
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Failed to prepare the cover image.'
      void messageApi.error(text)
    } finally {
      setPreparing(false)
    }

    return Upload.LIST_IGNORE
  }

  return (
    <div className="mb-6">
      {contextHolder}
      <div className="mb-2 font-medium">Cover</div>
      <div className="relative mb-3 aspect-video w-full max-w-xl overflow-hidden rounded border border-gray-200 bg-gray-50">
        {previewUrl ? (
          // Blob previews and OSS URLs stay on a plain img, same as the avatar preview.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex min-h-40 flex-col items-center justify-center gap-2 text-gray-400">
            <PictureOutlined aria-hidden className="text-3xl" />
            <span>No cover image</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ImgCrop
          aspect={COVER_ASPECT}
          minAspect={COVER_ASPECT}
          maxAspect={COVER_ASPECT}
          aspectSlider={false}
          rotationSlider={false}
          quality={0.92}
          modalTitle="Crop cover"
          modalClassName="project-cover-crop-modal"
          modalWidth="min(880px, calc(100vw - 48px))"
          modalProps={{ centered: true }}
          beforeCrop={beforeCrop}
        >
          <Upload
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            showUploadList={false}
            beforeUpload={beforeUpload}
            disabled={disabled || preparing}
            maxCount={1}
          >
            <Button type="primary" loading={preparing} disabled={disabled}>
              {previewUrl ? 'Replace cover' : 'Upload cover'}
            </Button>
          </Upload>
        </ImgCrop>

        {pendingFile ? (
          <Button htmlType="button" disabled={disabled || preparing} onClick={clearPendingFile}>
            Clear selected cover
          </Button>
        ) : null}

        {!pendingFile && previewUrl ? (
          <Popconfirm title="Remove this cover when you save?" onConfirm={() => setRemoveSaved(true)} okText="Remove cover" cancelText="Cancel">
            <Button htmlType="button" danger disabled={disabled || preparing}>
              Remove cover
            </Button>
          </Popconfirm>
        ) : null}
      </div>

      {pendingCoverChange ? (
        <Text type="danger" className="mt-3 block max-w-xl">
          This cover change is not saved yet. Click {saveLabel} below to finish.
        </Text>
      ) : null}

      <div className="mt-3 max-w-xl">
        <label className="mb-1 block" htmlFor="project-cover-caption">
          Caption
        </label>
        <Input
          id="project-cover-caption"
          value={caption}
          placeholder="Optional. Used as the image alt text."
          onChange={(event) => setCaption(event.target.value)}
          disabled={disabled}
        />
      </div>
      <p className="mt-3 max-w-xl text-xs text-gray-500">JPG, PNG, or WebP. Files larger than 10MB are rejected before cropping. The crop is locked to 16:9.</p>
    </div>
  )
}
