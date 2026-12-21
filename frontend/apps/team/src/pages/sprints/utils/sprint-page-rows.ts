import pluralize from 'pluralize'
import type { Sprint, SprintMember, StudioDraftRow } from '@blacksmith/api'
import type { InnerSidebarHint } from '@/shared/components/studio-frame'
import { sprintHint, sprintLine } from '@/shared/utils'
import { draftName } from './draft-name'

/** One row of the Sprints page. */
export interface SprintPageRow {
  id: string
  to: string
  name: string
  /** Under its name: its number, when it runs, and how far along it is. */
  line: string
  /** How it stands, in colour: the running sprint's status. */
  hint?: InnerSidebarHint
  members: readonly SprintMember[]
}

/** A sprint as its row: "Sprint 7 · Nov 27 – Dec 11 · 3 days left · 6 of 16 done · 1 blocked". */
export function sprintPageRow(sprint: Sprint, to: string): SprintPageRow {
  return {
    id: sprint.id,
    to,
    name: sprint.name,
    line: sprintLine(sprint),
    hint: sprintHint(sprint),
    members: sprint.members,
  }
}

/** A sprint still being planned as its row, with how many tasks it has so far. */
export function draftPageRow(draft: StudioDraftRow, to: string): SprintPageRow {
  return {
    id: draft.id,
    to,
    name: draftName(draft),
    line: `Sprint ${draft.number} · ${pluralize('task', draft.task_count ?? 0, true)}`,
    members: [],
  }
}
