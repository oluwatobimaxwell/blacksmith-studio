import type { WorkspaceRole } from '../../hooks'

const ROLE_LABEL: Record<Exclude<WorkspaceRole, null>, string> = {
  owner: 'Owner',
  admin: 'Admin',
  instructor: 'Instructor',
  billing: 'Billing',
}

const KIND_LABEL: Record<string, string> = {
  personal: 'Personal',
  team: 'Team',
  school: 'School',
  hiring: 'Hiring',
}

/** The line under a workspace's name: what you are there if you run
 *  it, otherwise what kind of workspace it is. */
export function workspaceSubtitle(kind: string | undefined, role: WorkspaceRole): string {
  if (kind === 'personal') return 'Personal'
  if (role) return ROLE_LABEL[role]
  return (kind && KIND_LABEL[kind]) || 'Member'
}
