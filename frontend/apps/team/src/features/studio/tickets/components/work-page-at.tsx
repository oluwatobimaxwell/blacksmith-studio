import { SprintDetail } from '@/pages/sprint'
import { SprintsOverview } from '@/pages/sprints'
import type { WorkPage } from '../utils/work-page-at'
import { WorkBacklog } from './work-backlog'
import { WorkFlowBoard } from './work-flow-board'

/** The page of the project's work the Tickets tab has open, as the app's own pages show it: every sprint, the backlog,
 *  one sprint, or a Flow project's board. */
export function WorkPageAt({ page }: { page: WorkPage }) {
  if (page.kind === 'backlog') return <WorkBacklog />
  if (page.kind === 'board') return <WorkFlowBoard />
  if (page.kind === 'sprint') return <SprintDetail key={page.sprintId} sprintId={page.sprintId} />
  return <SprintsOverview />
}
