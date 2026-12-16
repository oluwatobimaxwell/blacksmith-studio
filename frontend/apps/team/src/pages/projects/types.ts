/**
 * Dashboard type bindings.
 *
 * The shape on the wire is `Project` from the generated SDK — we re-export
 * it here so dashboard components import from one local module instead of
 * the api package directly. Label maps keep their home here because they
 * are pure presentation concerns the backend doesn't own.
 */

import { FOCUS_LABEL } from '@/shared/utils'
import { ArchetypeEnum, SpecializationEnum, ProjectStatusEnum, type Project as ApiProject } from '@blacksmith/api'

export type Project = ApiProject
export type ProjectStatus = ProjectStatusEnum
export type ProjectArchetype = ArchetypeEnum
export type Specialization = SpecializationEnum

export const ARCHETYPE_LABEL: Record<ProjectArchetype, string> = {
  [ArchetypeEnum.STARTUP_SENIOR]: 'Startup Senior',
  [ArchetypeEnum.BIG_TECH_SENIOR]: 'Big-Tech Senior',
  [ArchetypeEnum.CRAFT_SENIOR]: 'Craft Senior',
}

/** Re-exported, not redefined. This was a second hand-maintained copy
 *  of the same map in `shared/utils/focus.ts`, and the two had already
 *  drifted apart on which focuses existed. One source, one place to
 *  add the next one. */
export const SPECIALIZATION_LABEL: Record<Specialization, string> = FOCUS_LABEL
/** Label for a raw archetype value — e.g. `project.effective_archetype`,
 *  which the API types as a bare string. Falls back to the raw value. */
export function archetypeLabel(value: string): string {
  return ARCHETYPE_LABEL[value as ProjectArchetype] ?? value
}

/** Label for a raw specialization value (see `archetypeLabel`). */
export function specializationLabel(value: string): string {
  return SPECIALIZATION_LABEL[value as Specialization] ?? value
}

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  [ProjectStatusEnum.ACTIVE]: 'Active',
  [ProjectStatusEnum.ARCHIVED]: 'Archived',
}

export const STATUS_INTENT: Record<ProjectStatus, 'success' | 'neutral'> = {
  [ProjectStatusEnum.ACTIVE]: 'success',
  [ProjectStatusEnum.ARCHIVED]: 'neutral',
}
