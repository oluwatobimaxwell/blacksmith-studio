import type { ProjectSession, SessionApp, Task } from '@blacksmith/api'
import { sessionTarget, taskTarget, type ChatTarget } from '@/api/hooks/chat'

/** The branch a studio's Code and Changes pages read: whose it is, what it is called, and whether a pull request is
 *  open from it. A ticket's, or a chat's in the codebase studio. */
export interface StudioBranch {
  target: ChatTarget
  /** '' before its first push: the default branch is read until then. */
  branch: string
  hasPr: boolean
  /** Its pull request's number; null before one is open. */
  prNumber: number | null
  /** The branch a chat's own is cut from, when it chose one; '' for the repository's default, and for a ticket. */
  base: string
  /** The Studio apps a chat works on beside the repository; none for a ticket. */
  apps: readonly SessionApp[]
}

export function ticketBranch(task: Pick<Task, 'id' | 'github_branch' | 'github_pr_number'>): StudioBranch {
  return {
    target: taskTarget(task.id),
    branch: task.github_branch || '',
    hasPr: Boolean(task.github_pr_number),
    prNumber: task.github_pr_number ?? null,
    base: '',
    apps: [],
  }
}

export function sessionBranch(
  projectId: string,
  session: Pick<ProjectSession, 'id' | 'branch' | 'github_pr_number' | 'base_branch' | 'apps'>,
): StudioBranch {
  return {
    target: sessionTarget(projectId, session.id),
    branch: session.branch,
    hasPr: Boolean(session.github_pr_number),
    prNumber: session.github_pr_number ?? null,
    base: session.base_branch,
    apps: session.apps,
  }
}

/** Where the codebase explorer reads the branch from. */
export function codebaseSourceOf(work: StudioBranch): { taskId: string } | { sessionId: string } {
  return work.target.kind === 'task' ? { taskId: work.target.taskId } : { sessionId: work.target.sessionId }
}
