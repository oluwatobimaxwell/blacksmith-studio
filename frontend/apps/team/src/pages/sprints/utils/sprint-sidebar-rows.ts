import pluralize from 'pluralize'
import type { Sprint, StudioDraftRow } from '@blacksmith/api'
import { sprintCode } from '@blacksmith/common'
import { formatSprintDates } from '@blacksmith/common/sprints-screen'
import type { InnerSidebarHint } from '@/shared/components/studio-frame'
import { deriveSprintStage, runningSprintRow, sprintDayLabel, sprintProgress } from '@/shared/utils'

/** One row of the sprints sidebar. */
export interface SprintSidebarRow {
  key: string
  /** Its address, or, where the pages are kept in place, the move there. */
  to: string | (() => void)
  label: string
  code: string
  meta: string
  /** How it stands, at the end of its row: the running sprint's status. */
  hint?: InnerSidebarHint
  isActive: boolean
}

/** A sprint's line under its name, by where it stands: while it runs, as every sidebar says a running sprint
 *  (runningSprintRow); when it starts and how much is planned before then; how much was done and when once over. */
function sprintMeta(sprint: Sprint): string {
  const { done, inScope } = sprintProgress(sprint.task_counts)
  const tasks = pluralize('task', inScope, true)
  switch (deriveSprintStage(sprint)) {
    case 'running':
    case 'overdue':
      return runningSprintRow(sprint).line
    case 'planned':
      return `Starts ${sprintDayLabel(sprint.start_date)} · ${tasks}`
    default:
      return `${done} of ${inScope} done · ${formatSprintDates(sprint.start_date, sprint.end_date)}`
  }
}

/** A sprint, as its row: its code and name, where it stands in a line under them, and for the one running, its status
 *  at the end. */
export function sprintRow(sprint: Sprint, to: SprintSidebarRow['to'], isActive: boolean): SprintSidebarRow {
  const stage = deriveSprintStage(sprint)
  return {
    key: sprint.id,
    to,
    label: sprint.name,
    code: sprintCode(sprint.number),
    meta: sprintMeta(sprint),
    hint: stage === 'running' || stage === 'overdue' ? runningSprintRow(sprint).hint : undefined,
    isActive,
  }
}

/** A list of sprints as rows, each opening its own page, the open one marked. */
export function sprintRows(
  sprints: Sprint[] | undefined,
  linkOf: (sprintId: string) => SprintSidebarRow['to'],
  openId: string | undefined,
): SprintSidebarRow[] {
  return (sprints ?? []).map((sprint) => sprintRow(sprint, linkOf(sprint.id), sprint.id === openId))
}

/** A sprint still being planned, as its row, opening in the sprint plan, with how many tasks it has so far. */
export function draftRow(draft: StudioDraftRow, to: SprintSidebarRow['to']): SprintSidebarRow {
  return {
    key: draft.id,
    to,
    label: draft.name || 'Untitled sprint',
    code: sprintCode(draft.number),
    meta: `Planning · ${pluralize('task', draft.task_count ?? 0, true)}`,
    isActive: false,
  }
}
