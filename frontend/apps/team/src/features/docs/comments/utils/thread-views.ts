import { StatusE46Enum, type ArtifactThread } from '@blacksmith/api'
import type { CommentThreadView } from '@blacksmith/ui-kit'
import type { ArtifactCommentType } from './artifact-comment-type'
import { commentAuthor } from './comment-author'
import { pendingSuggestions } from './pending-suggestions'

interface ThreadActions {
  type: ArtifactCommentType
  agentName: string
  onDecide: (thread: ArtifactThread, suggestionId: string, change: unknown, accepted: boolean) => void
}

/** The threads as their cards show them: comments, the agent working while it has not answered, and its pending
 *  suggestions. */
export function threadViews(
  threads: ArtifactThread[],
  { type, agentName, onDecide }: ThreadActions,
): CommentThreadView[] {
  return threads.map((thread) => ({
    id: thread.id,
    quote: thread.quote,
    isResolved: thread.status === StatusE46Enum.RESOLVED,
    comments: thread.comments.map((comment) => ({
      id: comment.id,
      author: commentAuthor(comment.author, comment.created_at),
      body: comment.body,
    })),
    working: thread.awaiting_agent ? `${agentName} is working on it` : undefined,
    suggestions: pendingSuggestions(thread).map((suggestion) => ({
      id: suggestion.id,
      change: type.describeChange?.(suggestion.change),
      onAccept: () => onDecide(thread, suggestion.id, suggestion.change, true),
      onReject: () => onDecide(thread, suggestion.id, suggestion.change, false),
    })),
  }))
}
