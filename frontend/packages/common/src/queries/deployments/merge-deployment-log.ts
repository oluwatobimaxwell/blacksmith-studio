import type { DeploymentDetail } from '@blacksmith/api'

/** A fresh read of a deploy added to the one before: the rest of its build log after what was read, or the whole of
 *  it in place of that when the server sent it from the start, which a cursor behind the one held shows. */
export function mergeDeploymentLog(previous: DeploymentDetail | undefined, next: DeploymentDetail): DeploymentDetail {
  if (!previous || next.log_cursor < previous.log_cursor) return next
  return { ...next, log: previous.log + next.log }
}
