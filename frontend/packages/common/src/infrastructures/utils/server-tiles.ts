import type { Machine, MachineChoice } from '@blacksmith/api'
import { machineMeters, machineState, type MachineMeter } from '../../machines/utils/machine-copy'

export type ServerTileNode = Pick<Machine, 'id' | 'name' | 'state' | 'role' | 'swarm_error'>

/** One of an infrastructure's servers in the grid. */
export interface ServerTile {
  node: ServerTileNode
  /** Its whole record, for the workspace's admins, who open it. */
  machine: Machine | null
  /** Under its name: its address while online, else how it stands. */
  line: string
  meters: MachineMeter[]
}

/** How a server stands, in a few words. */
export const SERVER_STATE_LINES: Record<string, string> = {
  online: 'Online',
  waiting: 'Waiting to connect',
  offline: 'Offline',
}

function machineLine(machine: Machine): string {
  if (machine.state === 'online') return machine.public_ip ?? 'Online'
  return machine.state === 'waiting' ? 'Waiting to connect' : machineState(machine).label
}

/** An infrastructure's servers as tiles: in full for the workspace's admins, as the setup names them for others, who
 *  see neither how busy each is nor why one could not join. */
export function serverTiles(
  full: { nodes: readonly Machine[] } | null,
  choice: { nodes: readonly MachineChoice[] } | null,
): ServerTile[] {
  if (full) {
    return full.nodes.map((machine) => ({
      node: machine,
      machine,
      line: machineLine(machine),
      meters: machineMeters(machine),
    }))
  }
  return (choice?.nodes ?? []).map((node) => ({
    node: { id: node.id, name: node.name, state: node.state, role: node.role, swarm_error: '' },
    machine: null,
    line: (node.state === 'online' && node.public_ip) || SERVER_STATE_LINES[node.state] || node.state,
    meters: [],
  }))
}
