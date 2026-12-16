import { useState } from 'react'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import type { Comment } from '@blacksmith/api'
import { useDeleteComment, useUpdateComment } from './use-comment-mutations'

interface UseCommentActionsArgs {
  comment: Comment
  subjectType: string
  subjectId: string
}

export interface CommentActionsVM {
  isEditing: boolean
  draft: string
  setDraft: (next: string) => void
  startEdit: () => void
  cancelEdit: () => void
  submitEdit: () => void
  isSavingEdit: boolean
  editError: string

  confirmModal: ReturnType<typeof useDisclosure>
  confirmDelete: () => Promise<void>
  isDeleting: boolean
}

export function useCommentActions({ comment, subjectType, subjectId }: UseCommentActionsArgs): CommentActionsVM {
  const update = useUpdateComment({ subjectType, subjectId })
  const destroy = useDeleteComment({ subjectType, subjectId })
  const toast = useToast()
  const confirmModal = useDisclosure()

  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(comment.body)
  const [editError, setEditError] = useState('')

  const startEdit = () => {
    setDraft(comment.body)
    setEditError('')
    setIsEditing(true)
  }

  const cancelEdit = () => {
    setEditError('')
    setIsEditing(false)
  }

  const submitEdit = () => {
    const trimmed = draft.trim()
    if (!trimmed) {
      setEditError('Comment cannot be empty.')
      return
    }
    if (trimmed === comment.body) {
      setIsEditing(false)
      return
    }
    setEditError('')
    update.mutate(
      { commentId: comment.id, body: trimmed },
      {
        onSuccess: () => setIsEditing(false),
        onError: (err) => setEditError(err.message || "Couldn't save edit"),
      },
    )
  }

  const confirmDelete = () =>
    new Promise<void>((resolve) => {
      destroy.mutate(
        { commentId: comment.id },
        {
          onSuccess: () => {
            confirmModal.onClose()
            resolve()
          },
          onError: (err) => {
            toast({
              intent: 'danger',
              title: "Couldn't delete comment",
              description: err.message,
            })
            resolve()
          },
        },
      )
    })

  return {
    isEditing,
    draft,
    setDraft: (next) => {
      if (editError) setEditError('')
      setDraft(next)
    },
    startEdit,
    cancelEdit,
    submitEdit,
    isSavingEdit: update.isPending,
    editError,
    confirmModal,
    confirmDelete,
    isDeleting: destroy.isPending,
  }
}
