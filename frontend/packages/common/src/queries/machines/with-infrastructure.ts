import type { Infrastructure, Machine } from '@blacksmith/api'
import type { InfrastructureEvent } from '../../live/servers'
import { replaceById } from '../../utils/replace-by-id'

/** The infrastructures as a message says one stands, or one of its servers; null when it names one not held yet. */
export function withInfrastructureEvent(
  list: readonly Infrastructure[],
  event: InfrastructureEvent,
): Infrastructure[] | null {
  if (event.action === 'changed') return replaceById(list, event.infrastructure)
  const held = list.find((each) => each.id === event.machine.infrastructure)
  const nodes = held && replaceById(held.nodes, event.machine)
  return held && nodes ? replaceById(list, { ...held, nodes }) : null
}

/** The machines as a message says an infrastructure's servers stand, or one of them; null when it names one not held. */
export function withMachinesEvent(list: readonly Machine[], event: InfrastructureEvent): Machine[] | null {
  const machines = event.action === 'changed' ? event.infrastructure.nodes : [event.machine]
  return machines.reduce<Machine[] | null>((held, machine) => held && replaceById(held, machine), [...list])
}
