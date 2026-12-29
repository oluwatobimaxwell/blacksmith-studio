import { Navigate } from 'react-router-dom'
import { AGENT_CHAT, StudioPanel } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { SprintsOverview } from './components'

/** The project's sprints, with the studio panel beside them: the EM's chat, and the person's code chats. */
export default function SprintsPage() {
  const p = useBuildPath()
  const { projectId } = useCurrentProject()

  if (!projectId) return <Navigate to={p.build(Path.Projects)} replace />

  return (
    <StudioPanel kind={AGENT_CHAT}>
      <SprintsOverview />
    </StudioPanel>
  )
}
