import type { BoardHandle } from '@blacksmith/whiteboard'
import type { ArtifactCommentType } from '../../../../comments'
import { threadPoint } from './thread-point'

/** A whiteboard's comments: started on an element or a spot, and a thread chosen in the panel brought into the middle
 *  of the board. The agent answers by changing the board itself, so a board takes no suggestions. */
export function boardCommentType(board: BoardHandle | null): ArtifactCommentType {
  return {
    howToComment: 'Press Comment on the bar, then click an element or a spot on the board.',
    reveal: (thread) => {
      const point = board && threadPoint(thread, board)
      if (point) board.reveal(point)
    },
  }
}
