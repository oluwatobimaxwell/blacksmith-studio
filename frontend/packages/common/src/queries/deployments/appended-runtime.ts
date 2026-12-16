import type { DeploymentRuntime } from '@blacksmith/api'
import type { RuntimeLogEvent } from '../../live/deploys'
import { mergeRuntime } from './merge-runtime'

/** A served deploy as held with a batch of its lines added: right after what is held, or in place of it when its
 *  server started its logs afresh; itself for lines it already has; null for lines past a gap, read instead. */
export function appendedRuntime(held: DeploymentRuntime, event: RuntimeLogEvent): DeploymentRuntime | null {
  const at = event.cursor - event.lines.length
  if (event.cursor <= held.cursor && at > 0) return held
  if (at !== held.cursor && at !== 0) return null
  return mergeRuntime(held, { ...held, lines: event.lines, cursor: event.cursor, skipped: 0 })
}
