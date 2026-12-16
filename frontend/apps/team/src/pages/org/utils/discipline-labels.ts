import type { DisciplineSettings } from '@blacksmith/api'

/** Each of a workspace's work disciplines by its key, as it is named; hidden ones too, as people may still hold them. */
export function disciplineLabels(disciplines: DisciplineSettings[] | undefined): Record<string, string> {
  return Object.fromEntries((disciplines ?? []).map((discipline) => [discipline.key, discipline.label]))
}
