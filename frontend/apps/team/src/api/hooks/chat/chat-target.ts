import type { RunScope } from '@/api/ws-v2'

/** Whose chat with a teammate: a ticket's, in its studio, or a person's project session, in Deployments. */
export type ChatTarget = { kind: 'task'; taskId: string } | { kind: 'session'; projectId: string; sessionId: string }

export function taskTarget(taskId: string): ChatTarget {
  return { kind: 'task', taskId }
}

export function sessionTarget(projectId: string, sessionId: string): ChatTarget {
  return { kind: 'session', projectId, sessionId }
}

/** Which of the project channel's events are this chat's: the socket's `where`. */
export function chatScope(target: ChatTarget): RunScope {
  return target.kind === 'task' ? { task_id: target.taskId } : { session_id: target.sessionId }
}

/** The ticket's or the session's own id: what its files are uploaded for, and what its drafts are kept under. */
export function chatOwnerId(target: ChatTarget): string {
  return target.kind === 'task' ? target.taskId : target.sessionId
}
