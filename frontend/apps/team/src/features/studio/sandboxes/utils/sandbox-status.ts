import type { ProjectSandbox } from '@blacksmith/api'

export type SandboxStatus = 'starting' | 'working' | 'idle'

/** What a running sandbox is doing: still starting, working on something, or waiting idle. */
export function sandboxStatus(sandbox: ProjectSandbox): SandboxStatus {
  if (sandbox.state === 'pending') return 'starting'
  return sandbox.is_busy ? 'working' : 'idle'
}

/** How each status is said and marked: green only for live work, amber for waiting on a start. */
export const SANDBOX_STATUS_LOOK: Record<SandboxStatus, { word: string; color: string }> = {
  working: { word: 'Working', color: 'success' },
  starting: { word: 'Starting', color: 'warning' },
  idle: { word: 'Idle', color: 'ink.faint' },
}
