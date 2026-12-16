import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Avatar, ConfirmModal, Flex, RecordRow } from '@blacksmith/ui-kit'
import type { Comment } from '@blacksmith/api'
import { CommentBody } from './comment-body'
import { CommentEditForm } from './comment-edit-form'
import { CommentHeader } from './comment-header'
import { CommentTombstone } from './comment-tombstone'
import { useCommentActions } from '../hooks'

interface CommentItemProps {
  comment: Comment
  subjectType: string
  subjectId: string
  currentUserId: number | null
  renderAuthorAccessory?: (comment: Comment) => ReactNode
}

/**
 * One comment, as a row in the thread.
 *
 * A row rather than a card: the list joins them with hairlines and
 * brings the padding, so a run of comments reads as one thread rather
 * than a stack of boxes. It declares nested controls because the
 * author's menu lives inside it, and a button inside a button is
 * invalid HTML.
 */
export function CommentItem({
  comment,
  subjectType,
  subjectId,
  currentUserId,
  renderAuthorAccessory,
}: CommentItemProps) {
  const author = comment.author
  const authorName = author?.name ?? 'Unknown'
  const isOwn = currentUserId !== null && author?.kind === 'user' && Number(author.id) === currentUserId

  const actions = useCommentActions({ comment, subjectType, subjectId })

  if (comment.is_deleted) return <CommentTombstone />

  const canManage = isOwn && !actions.isEditing

  return (
    <>
      <RecordRow hasNestedControls>
        <Flex gap="md" align="flex-start" w="full" minW={0}>
          <Avatar
            name={authorName}
            src={author?.avatar_url || undefined}
            bg="surface.subtle"
            color="ink.subtle"
            size="sm"
            flexShrink={0}
          />
          <Flex direction="column" flex={1} minW={0} gap="sm">
            <CommentHeader
              comment={comment}
              authorName={authorName}
              accessory={renderAuthorAccessory?.(comment)}
              onEdit={canManage ? actions.startEdit : undefined}
              onDelete={canManage ? actions.confirmModal.onOpen : undefined}
            />
            {actions.isEditing ? (
              <Box mt="xs">
                <CommentEditForm
                  draft={actions.draft}
                  setDraft={actions.setDraft}
                  onCancel={actions.cancelEdit}
                  onSubmit={actions.submitEdit}
                  isSaving={actions.isSavingEdit}
                  error={actions.editError}
                />
              </Box>
            ) : (
              <CommentBody body={comment.body} />
            )}
          </Flex>
        </Flex>
      </RecordRow>

      <ConfirmModal
        isOpen={actions.confirmModal.isOpen}
        onClose={actions.confirmModal.onClose}
        onConfirm={actions.confirmDelete}
        title="Delete comment?"
        description="This comment will be removed from the thread. This action can't be undone."
        confirmLabel="Delete"
        intent="danger"
        isLoading={actions.isDeleting}
      />
    </>
  )
}
