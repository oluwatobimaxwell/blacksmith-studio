import type { Machine, ServicePlacement } from '@blacksmith/api'
import { moveLine, type MoveLine } from './move-line'

/** Under a service with data: that it is being moved, why it stays on the main server, or why the last move failed. */
export function placementLine(
  placement: ServicePlacement,
  nodes: readonly Pick<Machine, 'id' | 'name'>[],
): MoveLine | null {
  if (placement.problem && !placement.moving_to) return { text: placement.problem, isError: false }
  return moveLine(
    nodes,
    placement.moving_to,
    placement.error,
    (name) => `Moving to ${name}: it is stopped while its data is copied there.`,
  )
}
