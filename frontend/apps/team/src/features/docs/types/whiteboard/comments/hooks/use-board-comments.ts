import { useCallback, useMemo, useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useShortcut } from '@blacksmith/common/shortcuts'
import type { BoardHandle } from '@blacksmith/whiteboard'
import { useArtifactComments, useCommentDraft, type PlacedComment } from '../../../../comments'
import { boardCommentType } from '../utils/board-comment-type'
import { commentTarget } from '../utils/comment-target'

/** Comments on a whiteboard: pressing Comment, then clicking an element or a spot, opens a new comment there for the
 *  agent, which opens a thread on it; Escape stops. Its threads show as pins on the board and in the Comments panel;
 *  choosing one in the panel brings it into view. Comments start only where the agent can be asked. */
export function useBoardComments(
  doc: ProjectDocument,
  board: BoardHandle | null,
  onAsk: ((request: string) => void) | undefined,
) {
  const type = useMemo(() => boardCommentType(board), [board])
  const comments = useArtifactComments(doc, type)
  const [isPlacing, setIsPlacing] = useState(false)
  const [placed, setPlaced] = useState<PlacedComment | null>(null)
  const draft = useCommentDraft(doc, placed, () => setPlaced(null), onAsk ?? (() => undefined), comments.select)
  useShortcut('Escape', () => setIsPlacing(false), isPlacing)

  const { select } = comments
  const place = useCallback(
    (left: number, top: number) => {
      if (!board) return
      setPlaced({ ...commentTarget(board, board.toBoard({ x: left, y: top })), left, top })
      setIsPlacing(false)
      select(null)
    },
    [board, select],
  )

  return {
    comments,
    draft,
    placed,
    isPlacing,
    canComment: Boolean(onAsk),
    togglePlacing: useCallback(() => {
      setPlaced(null)
      setIsPlacing((placing) => !placing)
    }, []),
    place,
  }
}

export type BoardCommentsState = ReturnType<typeof useBoardComments>
