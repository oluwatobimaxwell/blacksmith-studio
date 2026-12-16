import { CommentButton } from '../../../../comments'
import type { BoardCommentsState } from '../hooks/use-board-comments'

/** A board's Comment button, where the agent can be asked: pressed, the next click picks an element or a spot. */
export function BoardCommentButton({ comments }: { comments: BoardCommentsState }) {
  if (!comments.canComment) return null
  return (
    <CommentButton
      tooltip="Comment: click an element or a spot on the board"
      isPressed={comments.isPlacing}
      onToggle={comments.togglePlacing}
    />
  )
}
