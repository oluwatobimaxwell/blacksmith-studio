import type { ProjectSession, SessionApp, Task } from '@blacksmith/api'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import { sessionTarget, taskTarget, type ChatTarget } from '@/api/hooks/chat'
import { sessionApps } from './session-apps'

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
  /** Made on the server: a new chat is not until its first message, so its code is the project's default branch. */
  isMade: boolean
}

export function ticketBranch(task: Pick<Task, 'id' | 'github_branch' | 'github_pr_number'>): StudioBranch {
  return {
    target: taskTarget(task.id),
    branch: task.github_branch || '',
    hasPr: Boolean(task.github_pr_number),
    prNumber: task.github_pr_number ?? null,
    base: '',
    apps: [],
    isMade: true,
  }
}

export function sessionBranch(
  projectId: string,
  session: Pick<ProjectSession, 'id' | 'branch' | 'github_pr_number' | 'base_branch' | 'apps'>,
  isMade = true,
): StudioBranch {
  return {
    target: sessionTarget(projectId, session.id),
    branch: session.branch,
    hasPr: Boolean(session.github_pr_number),
    prNumber: session.github_pr_number ?? null,
    base: session.base_branch,
    apps: sessionApps(session),
    isMade,
  }
}

/** Where the codebase explorer reads the branch from: the project's default branch for a new chat. */
export function codebaseSourceOf(work: StudioBranch): CodebaseSource {
  if (work.target.kind === 'task') return { taskId: work.target.taskId }
  return work.isMade ? { sessionId: work.target.sessionId } : { projectId: work.target.projectId }
}
