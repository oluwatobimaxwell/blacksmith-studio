import type { Infrastructure } from '@blacksmith/api'

/** Whether removing a server first hands its infrastructure over to another manager: it is the main of several. */
export function handsOverFirst(
  machine: { id: string; infrastructure: string },
  infrastructures: readonly Infrastructure[],
): boolean {
  const infrastructure = infrastructures.find((each) => each.id === machine.infrastructure)
  return !!infrastructure && infrastructure.main === machine.id && infrastructure.nodes.length > 1
}
