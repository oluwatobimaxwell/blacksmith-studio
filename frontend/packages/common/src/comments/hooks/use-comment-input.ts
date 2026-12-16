import { type ComposerSendPayload, useToast } from '@blacksmith/ui-kit'
import type { PostCommentResponse } from '@blacksmith/api'
import { usePostComment } from './use-comment-mutations'

interface UseCommentInputArgs {
  subjectType: string
  subjectId: string | undefined
  onSent?: (result: PostCommentResponse) => void
}

export interface CommentInputVM {
  onSend: (payload: ComposerSendPayload) => Promise<void>
  isSending: boolean
}

export function useCommentInput({ subjectType, subjectId, onSent }: UseCommentInputArgs): CommentInputVM {
  const post = usePostComment({ subjectType, subjectId })
  const toast = useToast()

  const onSend = (payload: ComposerSendPayload) =>
    new Promise<void>((resolve) => {
      const body = payload.text.trim()
      if (!body) {
        resolve()
        return
      }
      post.mutate(
        { body },
        {
          onSuccess: (result) => {
            onSent?.(result)
            resolve()
          },
          onError: (err) => {
            toast({
              intent: 'danger',
              title: "Couldn't post comment",
              description: err.message,
            })
            resolve()
          },
        },
      )
    })

  return { onSend, isSending: post.isPending }
}
