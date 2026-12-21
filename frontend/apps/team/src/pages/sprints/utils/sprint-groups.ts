import type { Sprint, StudioDraftRow } from '@blacksmith/api'
import { draftPageRow, sprintPageRow, type SprintPageRow } from './sprint-page-rows'

export interface SprintGroup {
  label: string
  rows: SprintPageRow[]
  /** What is over starts folded, unless it is all there is. */
  isFolded: boolean
}

interface SprintsByStage {
  drafts: readonly StudioDraftRow[]
  active: readonly Sprint[]
  planned: readonly Sprint[]
  completed: readonly Sprint[]
  archived: readonly Sprint[]
}

/** Where a row leads: a sprint to its page, a draft back into its plan. */
interface SprintLinks {
  sprint: (sprintId: string) => string
  draft: (sprintId: string) => string
}

/** The project's sprints in the groups the Sprints page lists, what runs now first and what is over last; a group with
 *  nothing in it is left out. */
export function sprintGroups(sprints: SprintsByStage, links: SprintLinks): SprintGroup[] {
  const rows = (list: readonly Sprint[]) => list.map((sprint) => sprintPageRow(sprint, links.sprint(sprint.id)))
  const current = [
    { label: 'Active', rows: rows(sprints.active) },
    { label: 'Drafts', rows: sprints.drafts.map((draft) => draftPageRow(draft, links.draft(draft.id))) },
    { label: 'Upcoming', rows: rows(sprints.planned) },
  ].filter((group) => group.rows.length > 0)
  const over = [
    { label: 'Completed', rows: rows(sprints.completed) },
    { label: 'Archived', rows: rows(sprints.archived) },
  ].filter((group) => group.rows.length > 0)
  return [
    ...current.map((group) => ({ ...group, isFolded: false })),
    ...over.map((group) => ({ ...group, isFolded: current.length > 0 })),
  ]
}
