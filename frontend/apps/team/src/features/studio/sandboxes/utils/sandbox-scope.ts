import type { SandboxScope } from '@/api/hooks/project-sandboxes'

/** The drawer's choice of whose sandboxes it lists. */
export const SANDBOX_SCOPES: { value: SandboxScope; label: string }[] = [
  { value: 'project', label: 'This project' },
  { value: 'others', label: 'Other projects' },
  { value: 'workspace', label: 'Workspace' },
]

/** What an empty list says: why the project has none to free, or that the other projects have none. `isWaiting`: the
 *  drawer was opened for a turn waiting for one, which is told when it starts, or how to ask again. */
export function noSandboxWords(
  scope: SandboxScope,
  inUse: number,
  isWaiting: boolean,
): { title: string; description: string } {
  if (scope === 'others') {
    return {
      title: 'No other project has an agent computer running',
      description: 'Only the projects of this workspace you can open are listed.',
    }
  }
  const title = scope === 'project' ? 'No agent computer is running in this project' : 'No agent computer is running'
  if (inUse > 0) {
    const whose = inUse === 1 ? 'The agent computer in use belongs' : `The ${inUse} agent computers in use belong`
    const then = isWaiting ? ' The turn starts once one is free.' : ''
    return { title, description: `${whose} to projects you can't open.${then}` }
  }
  return {
    title,
    description: isWaiting
      ? 'None is in use, so the turn is not waiting for room. Try again on it to ask for one now.'
      : "None of this workspace's agent computers is in use.",
  }
}
