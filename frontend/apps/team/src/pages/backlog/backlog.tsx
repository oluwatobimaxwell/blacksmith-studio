import { Navigate } from 'react-router-dom'
import { AGENT_CHAT, StudioPanel } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { BacklogBoard } from './components/backlog-board'
import { useBacklogPage } from './hooks/use-backlog-page'

/** The backlog, with the studio panel beside it: the tech lead's chat about the backlog, kept with it. */
export default function BacklogPage() {
  const p = useBuildPath()
  const page = useBacklogPage()

  if (!page.projectId) return <Navigate to={p.build(Path.Projects)} replace />

  const board = <BacklogBoard page={page} />
  // Only once the backlog is known: the chat is kept with it, and opening before would ask for the ordinary one.
  if (!page.backlogId) return board
  return <StudioPanel kind={AGENT_CHAT}>{board}</StudioPanel>
}
