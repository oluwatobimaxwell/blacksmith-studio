import { useRouterPlace } from '@blacksmith/common/place'
import { useSprintsSidebar } from '../hooks'
import { SprintsSidebar } from './sprints-sidebar'

/** The work's inner sidebar, beside the sprints and the backlog, drawn by the rail. */
export default function SprintsRailSidebar() {
  return <SprintsSidebar {...useSprintsSidebar(useRouterPlace())} />
}
