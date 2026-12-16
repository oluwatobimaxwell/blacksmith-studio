import { SprintDetail } from '@/pages/sprint'
import { SprintsOverview } from '@/pages/sprints'
import type { WorkPage } from '../utils/work-page-at'
import { WorkBacklog } from './work-backlog'

/** The page of the project's work the Tickets tab has open, as the app's own pages show it: every sprint, the backlog,
 *  or one sprint. */
export function WorkPageAt({ page }: { page: WorkPage }) {
  if (page.kind === 'backlog') return <WorkBacklog />
  if (page.kind === 'sprint') return <SprintDetail key={page.sprintId} sprintId={page.sprintId} />
  return <SprintsOverview />
}
