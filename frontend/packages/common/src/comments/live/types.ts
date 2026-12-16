/** Mirrors `_agent_actor` in `apps/comments/realtime.py`. */
export interface AgentActor {
  slug: string
  name: string
  avatar_url: string
  kind: 'agent'
}

/** The thread a comment event is about. */
interface CommentThread {
  subject_type: string | null
  subject_id: string
}

/** The `data` of an `EventType.Comment` message: what happened on a thread. */
export type CommentEvent = CommentThread &
  (
    | { action: 'agent_typing_started'; agent: AgentActor }
    | { action: 'agent_typing_stopped'; agent: AgentActor; reason: string }
    | {
        action: 'created'
        comment_id: string
        author_user_id: string | null
        author_agent_slug: string | null
      }
  )
