import type { Project } from '@blacksmith/api'
import type { SelectFieldOption } from '@blacksmith/ui-kit'

/** The projects an app can be built in, as a select's options. */
export function projectOptions(projects: readonly Pick<Project, 'id' | 'name'>[]): SelectFieldOption[] {
  return projects.map((project) => ({ value: project.id, label: project.name }))
}
