import type { Task } from '@blacksmith/api'

/** Why the In review lane takes nothing: the workspace's plan has no
 *  code review. Every card answers for the same project, so the first
 *  that says no speaks for them all. Empty when review is available. */
export function reviewBlockedReason(tasks: Task[]): string {
  const denied = tasks.find((task) => task.capabilities?.can_request_review?.state === false)
  return denied?.capabilities.can_request_review.reason ?? ''
}
