import type { ProjectSandboxes } from '@blacksmith/api'
import type { SandboxEntry } from './sandbox-entry'
import { sandboxHeld, sandboxOpen } from './sandbox-room'

/** One line of a list of the workspace's machines: a sandbox in use, one free, or one this server holds back. */
export type MachineItem =
  { kind: 'busy'; key: string; entry: SandboxEntry } | { kind: 'open'; key: string } | { kind: 'held'; key: string }

/** The agent computers in use, each as a line. */
export function busyItems(entries: readonly SandboxEntry[]): MachineItem[] {
  return entries.map((entry): MachineItem => ({ kind: 'busy', key: entry.sandbox.id, entry }))
}

/** The machines in the order they are shown: each in use, then each free, then each held back. */
export function machineItems(entries: readonly SandboxEntry[], data: ProjectSandboxes | undefined): MachineItem[] {
  const open = data ? sandboxOpen(data) : 0
  const held = data ? sandboxHeld(data) : 0
  return [
    ...busyItems(entries),
    ...Array.from({ length: open }, (_, i): MachineItem => ({ kind: 'open', key: `open-${i}` })),
    ...Array.from({ length: held }, (_, i): MachineItem => ({ kind: 'held', key: `held-${i}` })),
  ]
}
