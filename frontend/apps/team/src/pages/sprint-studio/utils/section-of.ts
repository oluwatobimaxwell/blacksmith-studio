import { SPRINT_SECTIONS, type SprintSection, type SprintSectionId } from './sprint-sections'

/** One of the sprint's sections, by id. */
export function sectionOf(id: SprintSectionId): SprintSection {
  return SPRINT_SECTIONS.find((section) => section.id === id)!
}
