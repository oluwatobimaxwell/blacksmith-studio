import type { MachineReading, SandboxMachine, SandboxMachines } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { SandboxEvent, SandboxReadingEvent } from '../types'
import { newer } from './newer'
import { inScope, type RunScope } from './run-scope'

/**
 * A ticket's or a project session's sandboxes: the newer of the page's list and the last one the
 * socket sent, each with the newest reading either has for it.
 */
export function liveMachines(
  fetched: SandboxMachines | null,
  lists: readonly ChannelMessage<SandboxEvent>[],
  readings: readonly ChannelMessage<SandboxReadingEvent>[],
  scope: RunScope,
): SandboxMachine[] {
  const sent = [...lists].reverse().find(({ data }) => inScope(data, scope))?.data ?? null
  const list = sent ? newer(fetched, sent, (copy) => copy.at) : fetched
  if (!list) return []

  const latest = new Map<string, MachineReading>()
  for (const { data } of readings) {
    if (inScope(data, scope)) latest.set(data.sandbox_id, data.reading)
  }
  return list.machines.map((machine) => {
    const reading = latest.get(machine.id)
    return reading && (!machine.reading || reading.at > machine.reading.at) ? { ...machine, reading } : machine
  })
}
