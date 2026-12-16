import { useState, type KeyboardEvent } from 'react'
import { useFailureToast } from '@blacksmith/common/hooks'
import type { LinePick, LinesReference } from '../../composer/utils/code-references'
import type { CodeComments } from './use-code-comments'
import type { CodeReview } from '../../review/hooks/use-code-review'

/** A comment on picked lines: kept on the review for anyone to read, or, where the reader chats, sent to the teammate
 *  now or added to the next message. Esc lets it go. */
export function useLineComment(pick: LinePick, review: CodeReview, chat: CodeComments | null, onClose: () => void) {
  const [note, setNote] = useState('')
  const failed = useFailureToast()
  const referenceWith = (words: string): LinesReference => ({ kind: 'lines', ...pick, note: words.trim() })
  return {
    note,
    setNote,
    isCommenting: review.isCommenting,
    comment: (text: string) => {
      if (!text.trim()) return
      review.comment(pick, text, { onSuccess: onClose, onError: failed("Couldn't save the comment") })
    },
    toChat: chat && {
      teammateName: chat.teammate.name,
      send: () => {
        chat.send(referenceWith(note))
        onClose()
      },
      attach: () => {
        chat.attach(referenceWith(note))
        onClose()
      },
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      onClose()
    },
  }
}
