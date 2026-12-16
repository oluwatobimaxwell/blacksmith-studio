import type { DeploymentDetail } from '@blacksmith/api'
import type { DeployLogEvent } from '../../live/deploys'
import { mergeDeploymentLog } from './merge-deployment-log'

/** A deploy as held with a part of its build log added; itself for a part it already has; null for a part past its
 *  end, when the gap between is read instead. */
export function appendedLog(held: DeploymentDetail, event: DeployLogEvent): DeploymentDetail | null {
  if (event.cursor <= held.log_cursor) return held
  if (event.at !== held.log_cursor) return null
  return mergeDeploymentLog(held, { ...held, log: event.text, log_cursor: event.cursor })
}
