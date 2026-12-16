import { forwardRef, useImperativeHandle, useState, type ReactNode } from 'react'
import { Flex, RecordList, Text } from '@blacksmith/ui-kit'
import type { Comment } from '@blacksmith/api'
import { useParams } from 'react-router-dom'
import {
  AddCommentCta,
  AgentReplyingRow,
  LiveAgentReplying,
  CommentComposer,
  CommentEmpty,
  CommentItem,
  CommentsToolbar,
} from './components'
import { useCommentComposer, useCommentInput, useComments, type CommentsOrdering } from './hooks'

/** Ten to a page, the same as every other list beside it. */
const PAGE_SIZE = 10

export interface CommentSystemHandle {
  focusInput: () => void
}

interface CommentSystemProps {
  subjectType: string
  subjectId: string | undefined
  currentUserId: number | null
  isReadOnly?: boolean
  /** Rendered beside the author's name. The thread is subject-agnostic
   *  and this is where that stops being true for the caller — a task
   *  hangs its live-review status here, and nothing else has to know
   *  reviews exist. */
  renderAuthorAccessory?: (comment: Comment) => ReactNode
}

export const CommentSystem = forwardRef<CommentSystemHandle, CommentSystemProps>(function CommentSystem(
  { subjectType, subjectId, currentUserId, isReadOnly, renderAuthorAccessory },
  ref,
) {
  const [ordering, setOrdering] = useState<CommentsOrdering>('-created_at')
  const [isComposing, setIsComposing] = useState(false)
  const [page, setPage] = useState(1)
  const { data, isLoading, errorMessage } = useComments({
    subjectType,
    subjectId,
    ordering,
    page,
    pageSize: PAGE_SIZE,
  })
  const { projectId } = useParams<{ projectId: string }>()
  const comments = data?.results ?? []
  const count = data?.count ?? 0
  const hasComments = comments.length > 0
  // Reversing the thread while standing on page three would land the
  // reader somewhere they did not ask for.
  const toggleOrder = () => {
    setPage(1)
    setOrdering((current) => (current === '-created_at' ? 'created_at' : '-created_at'))
  }

  const hideComposer = () => setIsComposing(false)
  const input = useCommentInput({
    subjectType,
    subjectId,
    onSent: hideComposer,
  })
  const composer = useCommentComposer({
    input,
    isDisabled: isReadOnly,
    onCancel: hideComposer,
  })

  const revealComposer = () => {
    if (isReadOnly) return
    setIsComposing(true)
    window.setTimeout(() => composer.focus(), 0)
  }

  useImperativeHandle(ref, () => ({
    focusInput: () => {
      if (isReadOnly) return
      if (!isComposing) {
        revealComposer()
        return
      }
      composer.focus()
    },
  }))

  if (!subjectId) return null

  const showList = hasComments || composer.isSending

  return (
    <Flex direction="column" gap="md">
      {!isReadOnly && isComposing && !composer.isSending && (
        <CommentComposer composer={composer} onCancel={hideComposer} />
      )}
      {!isReadOnly && !isComposing && showList && <AddCommentCta onClick={revealComposer} />}

      {showList && count > 1 && <CommentsToolbar order={ordering} onToggleOrder={toggleOrder} />}

      {composer.isSending ? (
        <AgentReplyingRow />
      ) : (
        projectId && <LiveAgentReplying projectId={projectId} subjectId={subjectId} />
      )}

      {errorMessage && comments.length === 0 && !showList ? (
        <Text as="span" fontSize="13px" color="danger">
          {errorMessage}
        </Text>
      ) : (
        <RecordList
          items={comments}
          getItemKey={(comment) => comment.id}
          isLoading={isLoading}
          skeletonRows={2}
          page={page}
          pageCount={Math.max(1, Math.ceil(count / PAGE_SIZE))}
          pageSize={PAGE_SIZE}
          total={count}
          onPageChange={setPage}
          renderItem={(comment) => (
            <CommentItem
              comment={comment}
              subjectType={subjectType}
              subjectId={subjectId}
              currentUserId={currentUserId}
              renderAuthorAccessory={renderAuthorAccessory}
            />
          )}
          // Nothing to say about an empty thread while a reply to it
          // is in flight: the row above already says what is
          // happening, and "no comments yet" under it is a
          // contradiction.
          frameEmpty={false}
          emptyState={
            composer.isSending ? undefined : <CommentEmpty onAddComment={isReadOnly ? undefined : revealComposer} />
          }
        />
      )}
    </Flex>
  )
})
