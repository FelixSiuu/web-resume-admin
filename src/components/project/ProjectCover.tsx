'use client'

import { useEffect, useRef, useState } from 'react'
import { PictureOutlined } from '@ant-design/icons'
import { Button, Input, Popconfirm, Typography, Upload, message } from 'antd'
import type { UploadProps } from 'antd'
import ImgCrop from 'antd-img-crop'
import { useI18n } from '@/i18n/useI18n'
import { fill } from '@/i18n/fill'
import { contentLanguageLabel } from '@/i18n/locale'
import { COVER_ASPECT, COVER_CROP_TOO_LARGE_ERROR, validateCoverUploadFile, validateProjectCoverFile } from '@/utils/projectCover'
import type { CoverDraft } from '@/utils/projectImage'

const { Text } = Typography

type ProjectCoverProps = {
  disabled?: boolean
  /** Saved cover URL from `heroImage.url`. Null or blank keeps the placeholder. */
  imageUrl?: string | null
  /** Saved `heroImage.caption`, used as the image alt until the user edits it. */
  imageAlt?: string | null
  /** Saved `heroImage.captionZhHk`. Not used as the image alt. */
  savedCaptionZhHk?: string | null
  /** Saved `heroImage.captionZhCn`. Not used as the image alt. */
  savedCaptionZhCn?: string | null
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

export default function ProjectCover({
  disabled,
  imageUrl,
  imageAlt,
  savedCaptionZhHk,
  savedCaptionZhCn,
  saveLabel,
  onDraftChange
}: ProjectCoverProps) {
  const { t, localizeKnown } = useI18n()
  const resolvedSaveLabel = saveLabel ?? t.project.save
  const [messageApi, contextHolder] = message.useMessage()
  const [caption, setCaption] = useState(imageAlt ?? '')
  const [captionFrom, setCaptionFrom] = useState(imageAlt)
  const [captionZhHk, setCaptionZhHk] = useState(savedCaptionZhHk ?? '')
  const [captionZhHkFrom, setCaptionZhHkFrom] = useState(savedCaptionZhHk)
  const [captionZhCn, setCaptionZhCn] = useState(savedCaptionZhCn ?? '')
  const [captionZhCnFrom, setCaptionZhCnFrom] = useState(savedCaptionZhCn)
  const [localUrl, setLocalUrl] = useState<string | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [removeSaved, setRemoveSaved] = useState(false)
  const [imageFrom, setImageFrom] = useState(imageUrl)
  const localUrlRef = useRef<string | null>(null)
  const allowPrepare = useRef(true)
  const onDraftChangeRef = useRef(onDraftChange)

  if (imageAlt !== captionFrom) {
    setCaptionFrom(imageAlt)
    setCaption(imageAlt ?? '')
  }

  if (savedCaptionZhHk !== captionZhHkFrom) {
    setCaptionZhHkFrom(savedCaptionZhHk)
    setCaptionZhHk(savedCaptionZhHk ?? '')
  }

  if (savedCaptionZhCn !== captionZhCnFrom) {
    setCaptionZhCnFrom(savedCaptionZhCn)
    setCaptionZhCn(savedCaptionZhCn ?? '')
  }

  if (imageUrl !== imageFrom) {
    setImageFrom(imageUrl)
    setRemoveSaved(false)
  }

  useEffect(() => {
    onDraftChangeRef.current = onDraftChange
  }, [onDraftChange])

  useEffect(() => {
    onDraftChangeRef.current?.({ file: pendingFile, caption, captionZhHk, captionZhCn, removeSaved })
  }, [pendingFile, caption, captionZhHk, captionZhCn, removeSaved])

  useEffect(() => {
    return () => {
      if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
    }
  }, [])

  const previewUrl = shownImageUrl(localUrl, imageUrl, removeSaved)
  const alt = caption.trim() || t.cover.altFallback
  const savedCaption = (imageAlt ?? '').trim()
  const savedZhHk = (savedCaptionZhHk ?? '').trim()
  const savedZhCn = (savedCaptionZhCn ?? '').trim()
  const captionPending =
    Boolean(previewUrl) &&
    pendingFile === null &&
    !removeSaved &&
    (caption.trim() !== savedCaption || captionZhHk.trim() !== savedZhHk || captionZhCn.trim() !== savedZhCn)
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
      void messageApi.error(localizeKnown(result.errorMessage || t.cover.cannotUse))
      return false
    }
    return true
  }

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    if (!allowPrepare.current) return Upload.LIST_IGNORE

    const result = validateCoverUploadFile(file)
    if (!result.isValid) {
      void messageApi.error(localizeKnown(result.errorMessage || COVER_CROP_TOO_LARGE_ERROR))
      return Upload.LIST_IGNORE
    }

    const nextUrl = URL.createObjectURL(file)
    if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
    localUrlRef.current = nextUrl
    setLocalUrl(nextUrl)
    setPendingFile(file)
    setRemoveSaved(false)
    return Upload.LIST_IGNORE
  }

  return (
    <div className="mb-6">
      {contextHolder}
      <div className="mb-2 font-medium">{t.cover.label}</div>
      <div className="relative mb-3 aspect-video w-full max-w-xl overflow-hidden rounded border border-gray-200 bg-gray-50">
        {previewUrl ? (
          // Blob previews and OSS URLs stay on a plain img, same as the avatar preview.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt={alt} className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <div className="absolute inset-0 flex min-h-40 flex-col items-center justify-center gap-2 text-gray-400">
            <PictureOutlined aria-hidden className="text-3xl" />
            <span>{t.cover.empty}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ImgCrop
          aspect={COVER_ASPECT}
          aspectSlider={true}
          rotationSlider={false}
          quality={0.92}
          modalTitle={t.cover.cropTitle}
          modalClassName="project-cover-crop-modal"
          modalWidth="min(880px, calc(100vw - 48px))"
          modalProps={{ centered: true }}
          beforeCrop={beforeCrop}
        >
          <Upload
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            showUploadList={false}
            beforeUpload={beforeUpload}
            disabled={disabled}
            maxCount={1}
          >
            <Button type="primary" disabled={disabled}>
              {previewUrl ? t.cover.replace : t.cover.upload}
            </Button>
          </Upload>
        </ImgCrop>

        {pendingFile ? (
          <Button htmlType="button" disabled={disabled} onClick={clearPendingFile}>
            {t.cover.clear}
          </Button>
        ) : null}

        {!pendingFile && previewUrl ? (
          <Popconfirm title={t.cover.removeConfirm} onConfirm={() => setRemoveSaved(true)} okText={t.cover.remove} cancelText={t.common.cancel}>
            <Button htmlType="button" danger disabled={disabled}>
              {t.cover.remove}
            </Button>
          </Popconfirm>
        ) : null}
      </div>

      {pendingCoverChange ? (
        <Text type="danger" className="mt-3 block max-w-xl">
          {fill(t.cover.unsaved, { saveLabel: resolvedSaveLabel })}
        </Text>
      ) : null}

      <div className="mt-3 max-w-xl">
        <label className="mb-1 block" htmlFor="project-cover-caption">
          {t.cover.caption}
        </label>
        <Input
          id="project-cover-caption"
          value={caption}
          placeholder={t.cover.captionPlaceholder}
          onChange={(event) => setCaption(event.target.value)}
          disabled={disabled}
        />
      </div>
      <div className="mt-3 max-w-xl">
        <label className="mb-1 block" htmlFor="project-cover-caption-zh-hk">
          {contentLanguageLabel('Caption', 'zh-HK')}
        </label>
        <Input
          id="project-cover-caption-zh-hk"
          value={captionZhHk}
          placeholder={t.cover.optional}
          onChange={(event) => setCaptionZhHk(event.target.value)}
          disabled={disabled}
        />
      </div>
      <div className="mt-3 max-w-xl">
        <label className="mb-1 block" htmlFor="project-cover-caption-zh-cn">
          {contentLanguageLabel('Caption', 'zh-CN')}
        </label>
        <Input
          id="project-cover-caption-zh-cn"
          value={captionZhCn}
          placeholder={t.cover.optional}
          onChange={(event) => setCaptionZhCn(event.target.value)}
          disabled={disabled}
        />
      </div>
      <p className="mt-3 max-w-xl text-xs text-gray-500">
        {t.cover.hint}
      </p>
    </div>
  )
}
