import { useState } from 'react'
import { Shapes } from 'lucide-react'
import { ActionMenu, CanvasPreview, ConfirmModal, IconButton } from '@blacksmith/ui-kit'
import { MoreHorizontal, Trash2 } from 'lucide-react'
import { useCanvasAttachments, useDetachCanvas, useMessageCanvas } from '@/api/hooks/ai'
import { useCanvasViewer } from '@/shared/components/canvas-viewer'
import { OtherViews } from './other-views'
import { DashboardCard } from '@/shared/components/dashboard-card'

interface ViewsSectionProps {
  sprintId: string
}

/**
 * The views drawn for this sprint, with the newest one actually running.
 *
 * Last on the overview and full width: a canvas is a drawing, and half
 * the width would show it in the shape of a paragraph. It gets the whole
 * measure and the reader sees it without opening anything.
 *
 * One document is fetched, not all of them: the listing carries titles
 * only, and the body arrives for whichever view is on screen. The rest
 * are named underneath, so the sprint says what it has without paying
 * for it.
 */
export function ViewsSection({ sprintId }: ViewsSectionProps) {
  const { data, isLoading } = useCanvasAttachments({ sprintId })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false)
  const { open, canvasModal } = useCanvasViewer()
  const detach = useDetachCanvas()

  const attachments = data?.results ?? []
  // Newest first from the server, so the head of the list is the latest
  // unless the reader has picked another.
  const selected = attachments.find((a) => a.id === selectedId) ?? attachments[0]
  const canvas = useMessageCanvas(selected?.canvas.id)

  if (!isLoading && attachments.length === 0) return null

  return (
    <>
      <DashboardCard
        title="Views"
        icon={<Shapes size={13} strokeWidth={1.75} />}
        action={
          selected && (
            <ActionMenu
              placement="bottom-end"
              trigger={
                <IconButton
                  aria-label={`${selected.canvas.title} actions`}
                  icon={<MoreHorizontal size={13} aria-hidden />}
                  size="xs"
                  variant="ghost"
                  color="ink.faint"
                />
              }
              items={[
                {
                  label: 'Remove from this sprint',
                  icon: <Trash2 size={13} aria-hidden />,
                  isDanger: true,
                  onClick: () => setIsConfirmingRemove(true),
                },
              ]}
            />
          )
        }
      >
        {selected && (
          <CanvasPreview
            title={selected.canvas.title}
            summary={selected.canvas.summary}
            html={canvas.data?.html}
            designWidth={canvas.data?.design_width}
            isLoading={canvas.isLoading}
            hasError={canvas.isError}
            onExpand={() =>
              open({
                id: selected.canvas.id,
                title: selected.canvas.title,
              })
            }
          />
        )}

        {attachments.length > 1 && (
          <OtherViews attachments={attachments} selectedId={selected?.id} onSelect={setSelectedId} />
        )}
      </DashboardCard>
      {canvasModal}
      {selected && (
        <ConfirmModal
          isOpen={isConfirmingRemove}
          onClose={() => setIsConfirmingRemove(false)}
          onConfirm={() => {
            detach.mutate(selected.id)
            setSelectedId(null)
            setIsConfirmingRemove(false)
          }}
          title="Remove this view from the sprint?"
          // Said plainly because the word "remove" reads as deletion,
          // and this deletes nothing — the drawing is still in the
          // conversation it was made in, and can be filed again.
          description={`“${selected.canvas.title}” stops appearing on this sprint. It stays in the conversation it was drawn in.`}
          confirmLabel="Remove"
          intent="danger"
          isLoading={detach.isPending}
        />
      )}
    </>
  )
}
