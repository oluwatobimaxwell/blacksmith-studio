import type { AskAgentBoxState } from '../../../hooks/use-ask-agent-box'
import { BoardCommentButton } from '../comments/components/board-comment-button'
import type { BoardCommentsState } from '../comments/hooks/use-board-comments'
import { AskAgent } from '../../../components/ask-agent'

/** The end of a board's bar: commenting, and asking the agent. */
export function BoardBarEnd({ comments, ask }: { comments: BoardCommentsState; ask: AskAgentBoxState }) {
  return (
    <>
      <BoardCommentButton comments={comments} />
      <AskAgent box={ask} />
    </>
  )
}
