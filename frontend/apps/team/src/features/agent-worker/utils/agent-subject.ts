import type { ProjectSession, Task } from '@blacksmith/api'
import { sessionBranch, ticketBranch, type StudioBranch } from '@/features/studio/utils/studio-branch'

/** What the agent works on: the person's chat with no ticket, or a ticket's own studio chat; its branch, who it is
 *  with, and what it is called. */
export interface AgentSubject {
  /** Tells one chat from another, to start each afresh. */
  id: string
  work: StudioBranch
  teammateSlug: string
  name: string
}

export function sessionSubject(projectId: string, session: ProjectSession, isMade = true): AgentSubject {
  return {
    id: session.id,
    work: sessionBranch(projectId, session, isMade),
    teammateSlug: session.agent_slug ?? '',
    name: session.title || 'New chat',
  }
}

export function ticketSubject(task: Task): AgentSubject {
  return { id: task.id, work: ticketBranch(task), teammateSlug: task.assignee_agent_slug ?? '', name: task.code }
}
