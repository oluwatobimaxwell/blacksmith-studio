import type { SandboxScope } from '@/api/hooks/project-sandboxes'

/** The drawer's choice of whose sandboxes it lists. */
export const SANDBOX_SCOPES: { value: SandboxScope; label: string }[] = [
  { value: 'project', label: 'This project' },
  { value: 'others', label: 'Other projects' },
  { value: 'workspace', label: 'Workspace' },
]

/** What an empty list says: why the project has none to free, or that the other projects have none. */
export function noSandboxWords(scope: SandboxScope, inUse: number): { title: string; description: string } {
  if (scope === 'others') {
    return {
      title: 'No other project has a sandbox running',
      description: 'Only the projects of this workspace you can open are listed.',
    }
  }
  const title = scope === 'project' ? 'No sandbox is running in this project' : 'No sandbox is running'
  if (inUse > 0) {
    const machines = inUse === 1 ? 'The machine in use belongs' : `The ${inUse} machines in use belong`
    return { title, description: `${machines} to projects you can't open. The turn starts once one is free.` }
  }
  return {
    title,
    description: 'No machine is in use, so the turn is not waiting for room. Try again on it to ask for one now.',
  }
}
