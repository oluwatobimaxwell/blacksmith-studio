import { useCallback, useMemo } from 'react'
import type { ReviewFinding, TaskPrFile } from '@blacksmith/api'
import { DiffFile, type DiffLineSelection, type DiffMode } from '@blacksmith/common'
import { useFileThreads } from '../../review/hooks/use-file-threads'
import type { CodeComments } from '../../code/hooks/use-code-comments'
import type { CodeReview } from '../../review/hooks/use-code-review'
import type { ViewedFiles } from '../../review/hooks/use-viewed-files'
import { LineCommentCard } from '../../code/components/code-comments/line-comment-card'

interface Props {
  file: TaskPrFile
  notes: readonly ReviewFinding[]
  mode: DiffMode
  defaultOpen: boolean
  /** The review comments; null where lines cannot be commented on. */
  review: CodeReview | null
  chat: CodeComments | null
  viewed?: ViewedFiles
}

/** One file of the change, with the review comments on its lines under them, and lines picked to comment on. */
export function ReviewedDiffFile({ file, notes, mode, defaultOpen, review, chat, viewed }: Props) {
  const threads = useFileThreads(file, review, chat)
  // Kept steady, so the memoized diff draws again only when something it shows changes.
  const renderLineComment = useCallback(
    (pick: DiffLineSelection, close: () => void) =>
      review && <LineCommentCard pick={pick} review={review} chat={chat} onClose={close} />,
    [review, chat],
  )
  const isViewed = viewed?.isViewed(file)
  const viewedToggle = useMemo(
    () => (viewed && isViewed !== undefined ? { isViewed, onToggle: () => viewed.toggle(file) } : undefined),
    [viewed, isViewed, file],
  )
  return (
    <DiffFile
      file={file}
      notes={notes}
      mode={mode}
      defaultOpen={defaultOpen}
      threads={threads}
      renderLineComment={review ? renderLineComment : undefined}
      viewed={viewedToggle}
    />
  )
}
