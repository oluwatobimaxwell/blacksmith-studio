import type { ProjectMembership } from '@blacksmith/api'

/** The roster entry for a person, by their id. */
export function memberOf(members: ProjectMembership[], userId: number | null): ProjectMembership | undefined {
  return userId === null ? undefined : members.find((member) => member.user?.id === userId)
}
