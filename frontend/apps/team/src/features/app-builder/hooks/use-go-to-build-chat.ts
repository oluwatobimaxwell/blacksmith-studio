import { useNavigate } from 'react-router-dom'
import type { ProjectSession } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useStableCallback } from '@/shared/hooks'

/** Going to a code chat that builds an app, in its own project. */
export function useGoToBuildChat() {
  const navigate = useNavigate()
  const p = useBuildPath()
  return useStableCallback((session: ProjectSession) =>
    navigate(p.build(Path.ProjectStudioChat, { projectId: session.project, sessionId: session.id })),
  )
}
