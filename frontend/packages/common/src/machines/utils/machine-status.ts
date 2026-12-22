import type { Machine } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { machineState } from './machine-copy'

/** How a server stands beside its name on its page, in a word with its dot: online, waiting to connect, or offline
 *  with no dot. */
export function machineStatus(machine: Machine): { label: string; dot: LiveDotIntent | null } {
  if (machine.state === 'online') return { label: 'Online', dot: 'success' }
  if (machine.state === 'waiting') return { label: 'Waiting', dot: 'warning' }
  return { label: machineState(machine).label.split(',')[0]!, dot: null }
}
