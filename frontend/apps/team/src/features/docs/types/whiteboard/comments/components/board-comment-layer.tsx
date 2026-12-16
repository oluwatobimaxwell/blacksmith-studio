import { Box } from '@chakra-ui/react'
import { PinnedCommentsLayer } from '../../../../comments'
import type { BoardHandle } from '@blacksmith/whiteboard'
import type { BoardCommentsState } from '../hooks/use-board-comments'
import { useBoardPins } from '../hooks/use-board-pins'

/** The board's comments over its canvas: pins on the open threads, moving with the board, and, while Comment is
 *  pressed, a layer that takes the click where a new comment goes. */
export function BoardCommentLayer({ board, handle }: { board: BoardCommentsState; handle: BoardHandle | null }) {
  const spots = useBoardPins(handle, board.comments.raw)
  return (
    <PinnedCommentsLayer comments={board.comments} spots={spots} draft={board.draft} placed={board.placed}>
      {board.isPlacing && (
        <Box
          position="absolute"
          inset={0}
          pointerEvents="auto"
          cursor="crosshair"
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            board.place(event.clientX - box.left, event.clientY - box.top)
          }}
          aria-label="Click an element or a spot to comment on it"
        />
      )}
    </PinnedCommentsLayer>
  )
}
