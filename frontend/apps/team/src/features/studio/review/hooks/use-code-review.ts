import { useMemo } from 'react'
import type { DesignNoteStateEnum } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { useChatCodeReview, useMoveCodeNote, useWriteCodeNote, type ChatTarget } from '@/api/hooks/chat'
import { useStableCallback } from '@/shared/hooks'
import type { LinePick } from '../../composer/utils/code-references'

/** The review comments on the change, which anyone who can see it writes, wherever its lines are read: written on
 *  picked lines, and reopened or resolved by whoever may. */
export function useCodeReview(target: ChatTarget) {
  const { notes } = useChatCodeReview(target)
  const write = useWriteCodeNote(target)
  const move = useMoveCodeNote(target)
  // Fixed identities: they reach every line of code that can be commented on.
  const comment = useStableCallback((pick: LinePick, text: string, callbacks: Callbacks<unknown>) =>
    write.mutate(
      {
        path: pick.path,
        start_line: pick.start,
        end_line: pick.end,
        side: pick.side,
        quote: pick.code,
        text: text.trim(),
      },
      callbacks,
    ),
  )
  const moveNote = useStableCallback((noteId: string, next: DesignNoteStateEnum) =>
    move.mutate({ noteId, state: next }),
  )
  return useMemo(
    () => ({ notes, comment, isCommenting: write.isPending, move: moveNote }),
    [notes, comment, write.isPending, moveNote],
  )
}

export type CodeReview = ReturnType<typeof useCodeReview>
