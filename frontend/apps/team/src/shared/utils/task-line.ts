import { PullRequestStatusEnum, type Task } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'
import { taskDomainLabel } from './task-domain-label'

/** The pull request a task has open, by its number; none once it is merged or closed. */
function openPullRequest(task: Task): string | null {
  const isOpen =
    !!task.github_pr_number &&
    task.pull_request_status !== PullRequestStatusEnum.MERGED &&
    task.pull_request_status !== PullRequestStatusEnum.CLOSED
  return isOpen ? `PR #${task.github_pr_number}` : null
}

/** A task in one grey line under its title in a list: "LDG-104 · Backend · PR #12 · 2 hours ago". */
export function taskLine(task: Task): string {
  return [task.code, taskDomainLabel(task.domain), openPullRequest(task), formatRelativeTime(task.updated_at)]
    .filter(Boolean)
    .join(' · ')
}
