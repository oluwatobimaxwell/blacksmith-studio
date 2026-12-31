import type { ProjectSandbox } from '@blacksmith/api'
import { lockedWords, sandboxLine, sandboxTitle } from './sandbox-words'

/** One sandbox with the words its row and its stop question say. */
export interface SandboxEntry {
  sandbox: ProjectSandbox
  title: string
  line: string
  /** Said in place of freeing it for a reader who may not. */
  locked: string
}

/** The rows of a list of sandboxes, naming each one's project when the list spans several. */
export function sandboxEntries(sandboxes: readonly ProjectSandbox[], showsProject: boolean): SandboxEntry[] {
  return sandboxes.map((sandbox) => ({
    sandbox,
    title: sandboxTitle(sandbox),
    line: sandboxLine(sandbox, sandbox.agent_name || null, showsProject),
    locked: lockedWords(sandbox),
  }))
}
