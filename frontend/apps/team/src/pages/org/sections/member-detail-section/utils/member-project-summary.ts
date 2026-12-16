import type { MemberProject } from '@blacksmith/api'

/** A folded project's second line: what they do on it and that they made it, or that they join it on accepting. */
export function memberProjectSummary(project: MemberProject, disciplineLabel: string): string {
  if (project.is_invited) return 'Joins when they accept'
  return [disciplineLabel, project.is_project_owner ? 'Creator' : ''].filter(Boolean).join(' · ')
}
