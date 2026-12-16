import type { Infrastructure } from '@blacksmith/api'
import { moveLine, type MoveLine } from './move-line'

/** What the main server of several does: deploys start from it and its services run across them all, and while it is
 *  offline new deploys wait; with three managers, what losing another does. */
export function mainLine(infrastructure: Pick<Infrastructure, 'nodes'>, mainName: string): string {
  const managers = infrastructure.nodes.filter((node) => node.role === 'manager').length
  const kept = managers >= 3 ? ' If another manager goes offline, the rest keep running.' : ''
  return `Deploys start from ${mainName}, the main server, and its services run across all of them. While ${mainName} is offline, new deploys wait; what already runs keeps running.${kept}`
}

/** How a handover of its main server stands: under way, or why the last one did not happen. Nothing otherwise. */
export function handoverLine(
  infrastructure: Pick<Infrastructure, 'nodes' | 'handing_to' | 'handover_error'>,
): MoveLine | null {
  return moveLine(
    infrastructure.nodes,
    infrastructure.handing_to,
    infrastructure.handover_error,
    (name) => `Moving to ${name}: services with data stop while they are copied there.`,
  )
}
