import type { Machine } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'

/** The colour a server's page head is lit in by how it stands: online, waiting to connect, or none while offline. */
export function machineGlow(machine: Pick<Machine, 'state'>): LiveDotIntent | null {
  if (machine.state === 'online') return 'success'
  if (machine.state === 'waiting') return 'warning'
  return null
}
