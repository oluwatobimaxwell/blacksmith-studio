import { useRef, useState } from 'react'
import { useOutsideClick } from '@chakra-ui/react'
import type { ProjectDocument } from '@blacksmith/api'
import { useOpenArtifactThread } from '@blacksmith/common/queries/artifact-comments'
import { commentRequest } from '@blacksmith/common/utils/comment-request'

/** The part of an artifact a new comment is about, in its type's terms, and where it sits down the view. */
export interface CommentDraftTarget {
  anchor: Record<string, unknown>
  quote: string
  top: number
}

/** A new comment for the agent: what is typed, and sending it, which opens a thread on the part it is about and asks
 *  the agent to answer in it. The card stays until the thread is open, and keeps the comment when sending fails.
 *  Escape or a click outside its card puts it away. */
export function useCommentDraft(
  doc: ProjectDocument,
  target: CommentDraftTarget | null,
  onClose: () => void,
  onAsk: (request: string) => void,
  onOpened: (threadId: string) => void,
) {
  const open = useOpenArtifactThread(doc.id)
  const cardRef = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState('')
  const [failed, setFailed] = useState(false)
  const text = note.trim()

  const close = () => {
    setNote('')
    setFailed(false)
    onClose()
  }

  useOutsideClick({ ref: cardRef, handler: close, enabled: target !== null })

  const send = () => {
    if (!text || !target || open.isPending) return
    const { anchor, quote } = target
    setFailed(false)
    open.mutate(
      { path: { document_id: doc.id }, body: { anchor, quote, body: text, asks_agent: true } },
      {
        onSuccess: (thread) => {
          close()
          onAsk(commentRequest(text, quote, thread.id))
          onOpened(thread.id)
        },
        onError: () => setFailed(true),
      },
    )
  }

  return {
    target,
    cardRef,
    note,
    setNote,
    canSend: text.length > 0 && !open.isPending,
    /** The last send did not go through; the comment stays to send again. */
    error: failed ? 'The comment could not be sent. Try again.' : '',
    close,
    send,
  }
}

export type CommentDraftState = ReturnType<typeof useCommentDraft>
