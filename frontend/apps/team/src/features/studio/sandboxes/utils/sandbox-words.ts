import type { ProjectSandbox } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common/utils'
import { SANDBOX_WORK } from '../../run/utils/sandbox-work'

/** A row's title: the chat's name, the ticket's code and title, or for the project's own the work it does. */
export function sandboxTitle(sandbox: ProjectSandbox): string {
  if (sandbox.holder_kind === 'ticket') return [sandbox.holder_code, sandbox.holder_title].filter(Boolean).join(' ')
  if (sandbox.holder_kind === 'chat') return sandbox.holder_title
  return sandbox.busy_with ? SANDBOX_WORK[sandbox.busy_with] : 'Project work'
}

/** A row's grey line: its project when the list spans several, whose it is, then what is happening in it and since
 *  when. */
export function sandboxLine(sandbox: ProjectSandbox, agentName: string | null, showsProject = false): string {
  const whose = sandbox.holder_kind === 'project' ? 'Project' : sandbox.owner_name || 'No owner'
  return [showsProject ? sandbox.project_name : '', whose, sandboxDoing(sandbox, agentName)].filter(Boolean).join(' · ')
}

function sandboxDoing(sandbox: ProjectSandbox, agentName: string | null): string {
  if (sandbox.state === 'pending') return 'Starting'
  const since = sandbox.busy_since ? ` · ${formatRelativeTime(sandbox.busy_since)}` : ''
  if (agentName) return `${agentName} is working${since}`
  // The project's own is titled by its work already.
  if (sandbox.holder_kind === 'project') return `Running${since}`
  if (sandbox.is_busy) return `${sandbox.busy_with ? SANDBOX_WORK[sandbox.busy_with] : 'In use'}${since}`
  return `Idle · used ${formatRelativeTime(sandbox.last_used_at)}`
}

/** How full the workspace's machines are, for the drawer's head. */
export function machinesInUse(inUse: number, limit: number | null | undefined): string {
  const count = limit ? `${inUse} of ${limit}` : `${inUse}`
  return `${count} agent computer${(limit ?? inUse) === 1 ? '' : 's'} in use across this workspace`
}

/** How many of the workspace's machines are in use, in short beside the sidebar's account: "2/5", or "2" with no
 *  limit. */
export function machinesInUseShort(inUse: number, limit: number | null | undefined): string {
  return limit ? `${inUse}/${limit}` : `${inUse}`
}

/** In place of freeing, for a reader who may not: work that is not a turn frees itself, and anything else is not
 *  theirs to free. */
export function lockedWords(sandbox: ProjectSandbox): string {
  return sandbox.is_busy && !sandbox.agent_slug ? 'Frees itself' : 'Not yours'
}

/** What agent computers are, in a line under their name. */
export const AGENT_COMPUTERS_ABOUT = 'The computers your agents work in, shared by every project in the workspace.'
