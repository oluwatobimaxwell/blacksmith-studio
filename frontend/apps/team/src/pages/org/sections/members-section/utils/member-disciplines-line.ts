import type { MemberWorkRow } from '@blacksmith/api'

/** The work disciplines a member holds over their projects, each once, the first two by name and the rest as a count; empty
 *  when they hold none the workspace knows. */
export function memberDisciplinesLine(member: MemberWorkRow, labels: Record<string, string>): string {
  const names = [...new Set(member.projects.map((project) => labels[project.discipline]).filter(Boolean))]
  if (names.length <= 2) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
}
