import { TaskStatusEnum, type Task } from '@blacksmith/api'

/** Why nobody reviews this ticket: the workspace's plan has no code
 *  review. Empty when somebody does. */
export function reviewBlockedReason(task: Task): string {
  // A row that came without capabilities (a live update, an old cache)
  // is taken to have review: the server refuses one the plan leaves out.
  const review = task.capabilities?.can_request_review
  return !review || review.state ? '' : review.reason
}

/** The statuses the picker shows but doesn't offer, with why. */
export function unavailableStatuses(task: Task): Partial<Record<TaskStatusEnum, string>> {
  const reason = reviewBlockedReason(task)
  return reason ? { [TaskStatusEnum.IN_REVIEW]: reason } : {}
}
