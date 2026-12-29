import { AGENT_SESSION_KIND, useProjectSessions } from '@/api/hooks/project-sessions'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** Where a way into the studio goes: the person's last code chat on the project, or a new one when they have none. */
export function useStudioHref(projectId: string): string {
  const { sessions } = useProjectSessions(projectId, AGENT_SESSION_KIND)
  const p = useBuildPath()
  const last = sessions[0]?.id
  return last ? p.build(Path.ProjectStudioChat, { sessionId: last }) : p.build(Path.ProjectStudio)
}
