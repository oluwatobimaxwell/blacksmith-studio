import type { ProjectSandboxes } from '@blacksmith/api'
import { sandboxEntries } from './sandbox-entry'
import { sandboxHeld, sandboxOpen } from './sandbox-room'
import { SANDBOX_STATUS_LOOK, type SandboxStatus, sandboxStatus } from './sandbox-status'

/** How one computer on the desk stands: running as it is, in use in a project the reader cannot open, free, or one
 *  this server will not run. */
export type DeskState = SandboxStatus | 'unseen' | 'free' | 'held'

/** One of the workspace's agent computers on the desk, with what its tooltip says. */
export interface DeskComputer {
  key: string
  state: DeskState
  label: string
}

const many = (count: number, state: DeskState, label: string): DeskComputer[] =>
  Array.from({ length: count }, (_, i) => ({ key: `${state}-${i}`, state, label }))

/** Every agent computer the workspace may have, in the order the desk shows them: those running the reader can see,
 *  those running elsewhere, then those free, then those this server holds back. */
export function deskComputers(data: ProjectSandboxes | undefined): DeskComputer[] {
  if (!data) return []
  const seen = sandboxEntries(data.sandboxes, true).map((entry): DeskComputer => {
    const state = sandboxStatus(entry.sandbox)
    return { key: entry.sandbox.id, state, label: `${entry.title} · ${SANDBOX_STATUS_LOOK[state].word}` }
  })
  return [
    ...seen,
    ...many(Math.max(0, data.in_use - seen.length), 'unseen', "In use in a project you can't open"),
    ...many(sandboxOpen(data), 'free', 'Free'),
    ...many(sandboxHeld(data), 'held', 'Not on this server'),
  ]
}
