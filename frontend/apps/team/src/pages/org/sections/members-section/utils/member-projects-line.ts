import type { MemberWorkRow } from '@blacksmith/api'

/** The projects a member is on, the first two by name and the rest as a count; empty when they are on none. */
export function memberProjectsLine(member: MemberWorkRow): string {
  const names = member.projects.map((project) => project.name)
  if (names.length <= 2) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
}
