import { Navigate, useParams } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { AGENT_CHAT, StudioPanel } from '@/features/studio-panel'
import { useCurrentProject } from '@/shared/hooks'
import { SprintDetail } from './components'
import { useSprintDetail } from './hooks'

/**
 * The sprint, as two tabs rather than one long column: its tasks, as a
 * board or a list, and its dashboard.
 *
 *   ┌────────────────────────────────────────────────┐
 *   │ S01  Restaurants data path      [Planned]  ⋯   │ ← pinned
 *   │ ▶ Ready to start?           [ Start sprint ]   │ ← pinned
 *   │ ┌────────┬────────────┐                        │
 *   │ │ Tasks  │ Dashboard  │                        │ ← tabs
 *   └────────────────────────────────────────────────┘
 *
 * Orientation used to sit above the board in the same column, so
 * reaching the work meant scrolling past the brief every morning on a
 * sprint you were already three days into. Split, the board starts at
 * the top of the viewport and the read-up keeps its room.
 *
 * Two things stay pinned above the tabs. The header, because it says
 * which sprint you are in. And the next-action banner, because it
 * carries the transitions — start the sprint, close it out — and a "Start sprint" button reachable only
 * from the Dashboard tab is a button somebody standing on the board
 * cannot find.
 *
 * Beside it, the studio panel: the EM's chat about this sprint, kept with it, and the person's code chats. The page can
 * be widened to the whole screen from its top row, and stays so for every sprint.
 */
export default function SprintDetailPage() {
  const { workspaceId, projectId, project } = useCurrentProject()
  const p = useBuildPath()
  const { sprintId = '' } = useParams<{ sprintId: string }>()
  const { sprint } = useSprintDetail({ sprintId })

  if (!projectId || !workspaceId) return <Navigate to={p.build(Path.Projects)} replace />

  const breadcrumb = [
    { label: project?.name || 'Project', to: p.build(Path.Project) },
    { label: 'Sprints', to: p.build(Path.Sprints) },
    { label: sprint ? `Sprint ${String(sprint.number).padStart(2, '0')}` : 'Sprint' },
  ]

  return (
    <StudioPanel kind={AGENT_CHAT}>
      <SprintDetail sprintId={sprintId} breadcrumbItems={breadcrumb} />
    </StudioPanel>
  )
}
