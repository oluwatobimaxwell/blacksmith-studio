import { Navigate, useParams } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { AGENT_CHAT, StudioPanel } from '@/features/studio-panel'
import { useCurrentProject } from '@/shared/hooks'
import { SprintBarTrail, SprintDetail } from './components'
import { useSprintDetail } from './hooks'

/**
 * The sprint, as two tabs rather than one long column: its tasks, as a board or a list, and its dashboard. Where it
 * sits, "Work / Sprint 7", is in the studio's bar; its head says which it is and where it stands; the step it waits on,
 * such as starting it, sits over both tabs, so the button is there wherever someone stands.
 *
 * Beside it, the studio panel: the EM's chat about this sprint, kept with it, and the person's code chats.
 */
export default function SprintDetailPage() {
  const { workspaceId, projectId } = useCurrentProject()
  const p = useBuildPath()
  const { sprintId = '' } = useParams<{ sprintId: string }>()
  const { sprint } = useSprintDetail({ sprintId })

  if (!projectId || !workspaceId) return <Navigate to={p.build(Path.Projects)} replace />

  return (
    <StudioPanel kind={AGENT_CHAT}>
      {sprint && <SprintBarTrail sprint={sprint} />}
      <SprintDetail sprintId={sprintId} />
    </StudioPanel>
  )
}
