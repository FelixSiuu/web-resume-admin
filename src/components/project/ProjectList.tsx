'use client'

import React from 'react'
import { EditOutlined, LikeFilled, PlusOutlined, QuestionCircleOutlined, HolderOutlined } from '@ant-design/icons'
import { Button, Col, Empty, Listy, message, Popconfirm, Row, Spin, Switch } from 'antd'
import { useProjectListQuery, useProjectMutations } from '@/hooks/useProjectsHooks'
import { useRouter } from 'next/navigation'
import { fill } from '@/i18n/fill'
import { useI18n } from '@/i18n/useI18n'
import type { DragEndEvent } from '@dnd-kit/core'
import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { projectImageFrom } from '@/utils/projectImage'

type ProjectRowProps = Project & {
  sortingEnabled: boolean
  isDeleteLoading: boolean
  onEdit: (slug: string) => void
  onDelete: (slug: string) => void
}

function ProjectRow({ slug, name, sortOrder, featured, heroImage, sortingEnabled, isDeleteLoading, onEdit, onDelete }: ProjectRowProps) {
  const { t } = useI18n()
  const thumbnail = projectImageFrom(heroImage, name)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: sortOrder,
    disabled: !sortingEnabled
  })

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    ...(isDragging ? { position: 'relative', zIndex: 1 } : {})
  }

  return (
    <Row data-shadow={isDragging} ref={setNodeRef} className='items-center' style={style} gutter={{ xs: 8, sm: 16, md: 24, lg: 32 }}>
      {sortingEnabled ? (
        <Col>
          <Button type="text" size="small" icon={<HolderOutlined />} style={{ cursor: 'move' }} ref={setActivatorNodeRef} {...attributes} {...listeners} />
        </Col>
      ) : null}
      <Col flex="auto">
        <div className="flex items-center gap-3">
          {thumbnail ? (
            // List thumbnails are OSS URLs, same as the avatar preview.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumbnail.url} alt={thumbnail.alt} className="h-12 w-20 shrink-0 rounded object-cover" />
          ) : null}
          <h3>
            {name} {featured ? <LikeFilled aria-label={t.project.featuredMark} style={{ color: 'red' }} /> : null}
          </h3>
        </div>
      </Col>
      <Col>
        <Button type="link" icon={<EditOutlined />} onClick={() => onEdit(slug)}>
          {t.common.editLower}
        </Button>
      </Col>
      <Col>
        <Popconfirm title={t.common.deleteTheData} onConfirm={() => onDelete(slug)} okText={t.common.ok} cancelText={t.common.cancel} icon={<QuestionCircleOutlined style={{ color: 'red' }} />}>
          <Button type="link" danger disabled={isDeleteLoading}>
            {t.common.deleteLower}
          </Button>
        </Popconfirm>
      </Col>
    </Row>
  )
}

export default function ProjectList() {
  const { t, href, localizeKnown } = useI18n()
  const router = useRouter()
  const [messageApi, contextHolder] = message.useMessage()
  const { list, isLoadingList } = useProjectListQuery()
  const { deleteProject, reorderProjects, isDeleteLoading, isReorderLoading } = useProjectMutations()
  const [sortList, setSortList] = React.useState<Project[]>([])
  const [groupByFeatured, setGroupByFeatured] = React.useState(false)
  const sortingEnabled = !groupByFeatured
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 1 }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )

  const showList = sortList.length ? sortList : list

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!sortingEnabled || !over || active.id === over.id) {
      return
    }
    const newList = arrayMove(
      showList,
      showList.findIndex((item) => item.sortOrder === active.id),
      showList.findIndex((item) => item.sortOrder === over.id)
    )
    setSortList(newList)
  }

  const onDelete = async (slug: string) => {
    try {
      await deleteProject(slug)
      messageApi.success(t.common.deleteSuccess)
    } catch (error) {
      if (error instanceof Error) messageApi.error(localizeKnown(error.message))
    }
  }

  const onChange = (checked: boolean) => {
    setGroupByFeatured(checked)
    if (checked) {
      setSortList([])
    }
  }

  const handleSort = async () => {
    try {
      await reorderProjects({
        slugs: sortList.map((item) => item.slug)
      })
      setSortList([])
      messageApi.success(t.project.reorderSuccess)
    } catch (error) {
      if (error instanceof Error) messageApi.error(localizeKnown(error.message))
    }
  }

  const hasOrderChanged = (): boolean => {
    if (!sortingEnabled || sortList.length === 0) return false
    const originalOrder = list.map((item) => item.slug).join(',')
    const newOrder = sortList.map((item) => item.slug).join(',')
    return originalOrder !== newOrder
  }

  const listContent = (
    <SortableContext items={showList.map((item) => item.sortOrder)} strategy={verticalListSortingStrategy} disabled={!sortingEnabled}>
      <Listy<Project>
        items={showList}
        group={
          groupByFeatured
            ? {
                key: (project) => (project.featured ? 'featured' : 'normal'),
                title: (groupKey) => (groupKey === 'featured' ? t.project.featuredProjects : t.project.normalProjects)
              }
            : undefined
        }
        rowKey="slug"
        itemRender={(item) => (
          <ProjectRow
            {...item}
            sortingEnabled={sortingEnabled}
            isDeleteLoading={isDeleteLoading}
            onEdit={(slug) => router.push(href(`/overview/projects/${slug}`))}
            onDelete={(slug) => void onDelete(slug)}
          />
        )}
      />
    </SortableContext>
  )

  return (
    <>
      {contextHolder}

      {isLoadingList ? <Spin /> : null}

      {!isLoadingList && showList.length === 0 ? <Empty className="my-8" description={t.project.empty} /> : null}

      {showList.length > 0 ? (
        <Row className="mb-4">
          <Col flex="auto">
            <Switch checked={groupByFeatured} onChange={onChange} /> {fill(t.project.groupByFeatured, { state: groupByFeatured ? t.common.on : t.common.off })}
          </Col>

          <Col>
            {hasOrderChanged() && (
              <Button type="link" onClick={() => void handleSort()} loading={isReorderLoading}>
                {t.project.saveOrder}
              </Button>
            )}
          </Col>
        </Row>
      ) : null}

      {showList.length > 0 ? (
        sortingEnabled ? (
          <DndContext id="listy-drag-sorting" sensors={sensors} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
            {listContent}
          </DndContext>
        ) : (
          listContent
        )
      ) : null}

     <p>
      <Button type="primary" icon={<PlusOutlined />} className="mt-4" onClick={() => router.push(href('/overview/projects/new'))}>
        {t.project.add}
      </Button>
     </p>
    </>
  )
}
