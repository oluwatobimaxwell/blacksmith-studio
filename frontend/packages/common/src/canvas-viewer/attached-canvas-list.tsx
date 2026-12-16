import { useState, type ReactNode } from 'react'
import type { CanvasAttachment } from '@blacksmith/api'
import { ConfirmModal, RecordList, Text } from '@blacksmith/ui-kit'
import { AttachedCanvasRow } from './attached-canvas-row'

export interface AttachedCanvasListProps {
  attachments: CanvasAttachment[]
  isLoading?: boolean
  onOpen: (attachment: CanvasAttachment) => void
  /** Omitted where the reader may not unfile — the row then has no
   *  kebab at all rather than a menu of one disabled item. */
  onDetach?: (attachment: CanvasAttachment) => void
  emptyLabel?: string
  /** What to draw when there is nothing filed. A dashboard row that
   *  nobody asked for keeps the one grey line `emptyLabel` gives it;
   *  a tab somebody opened is owed more, and passes it here. */
  empty?: ReactNode
  /** See `RecordList.frameEmpty`. */
  frameEmpty?: boolean
  /** Paging, where the caller is doing the fetching. Omit and the
   *  list shows everything it was handed. */
  page?: number
  pageCount?: number
  pageSize?: number
  total?: number
  onPageChange?: (page: number) => void
}

/**
 * The views filed against one piece of work, as lines rather than
 * cards.
 *
 * Both surfaces that show this — a row in the sprint's ledger and a tab
 * on a task — are set in type on the page itself, and the sprint
 * dashboard says outright that it has no cards anywhere. A row of
 * bordered accent tiles would be the loudest thing on either page, for
 * content that is a list of names until someone opens one.
 *
 * The whole line opens the view. The kebab is the only other target,
 * because unfiling is the one thing you can do to a view from here that
 * isn't looking at it.
 */
export function AttachedCanvasList({
  attachments,
  isLoading = false,
  onOpen,
  onDetach,
  emptyLabel = 'No views filed here yet.',
  empty,
  frameEmpty,
  page,
  pageCount,
  pageSize,
  total,
  onPageChange,
}: AttachedCanvasListProps) {
  // Which one the reader is being asked about. Held rather than a bare
  // boolean so the prompt can name the view — "remove it?" with no
  // subject is how people confirm the wrong row.
  const [pendingRemoval, setPendingRemoval] = useState<CanvasAttachment | null>(null)
  return (
    <>
      <RecordList
        items={attachments}
        getItemKey={(attachment) => attachment.id}
        isLoading={isLoading}
        skeletonRows={2}
        page={page}
        pageCount={pageCount}
        pageSize={pageSize}
        total={total}
        onPageChange={onPageChange}
        frameEmpty={frameEmpty}
        emptyState={
          empty ?? (
            <Text fontSize="sm" color="ink.muted" px="lg" py="md">
              {emptyLabel}
            </Text>
          )
        }
        renderItem={(attachment) => (
          <AttachedCanvasRow
            attachment={attachment}
            onOpen={() => onOpen(attachment)}
            onRemove={onDetach ? () => setPendingRemoval(attachment) : undefined}
          />
        )}
      />
      {pendingRemoval && onDetach && (
        <ConfirmModal
          isOpen
          onClose={() => setPendingRemoval(null)}
          onConfirm={() => {
            onDetach(pendingRemoval)
            setPendingRemoval(null)
          }}
          title="Remove this view?"
          description={`“${pendingRemoval.canvas.title}” stops appearing here. It stays in the conversation it was drawn in.`}
          confirmLabel="Remove"
          intent="danger"
        />
      )}
    </>
  )
}
