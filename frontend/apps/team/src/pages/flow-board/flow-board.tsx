import { Navigate } from 'react-router-dom'
import { AGENT_CHAT, StudioPanel } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { FlowBoardScreen } from './components'
import { useFlowBoardPage } from './hooks/use-flow-board-page'

/** A Flow project's board, with the studio panel beside it. A project on sprints goes to its sprints. */
export default function FlowBoardPage() {
  const p = useBuildPath()
  const page = useFlowBoardPage()

  if (!page.projectId) return <Navigate to={p.build(Path.Projects)} replace />
  if (page.isProjectKnown && !page.isFlow) return <Navigate to={p.build(Path.Sprints)} replace />
  return (
    <StudioPanel kind={AGENT_CHAT}>
      <FlowBoardScreen page={page} />
    </StudioPanel>
  )
}
