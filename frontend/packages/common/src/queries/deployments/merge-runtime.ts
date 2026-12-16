import type { DeploymentRuntime } from '@blacksmith/api'
import { skippedLine } from '../../log-viewer/skipped-line'

/** Lines kept on the page, newest; a long-running service would otherwise grow the page without end. */
const KEEP_LINES = 5000

/** A fresh read added to what was read before: its lines appended, after a line saying how many were let go before
 *  they were read when some were, or in place of them when the server started its logs afresh, which it shows by a
 *  cursor behind the one already held. */
export function mergeRuntime(previous: DeploymentRuntime | undefined, next: DeploymentRuntime): DeploymentRuntime {
  const isAfresh = !previous || next.cursor < previous.cursor
  const gap = !isAfresh && next.skipped > 0 ? [skippedLine(next.skipped)] : []
  const lines = isAfresh ? next.lines : [...previous.lines, ...gap, ...next.lines]
  return { ...next, lines: lines.slice(-KEEP_LINES) }
}
