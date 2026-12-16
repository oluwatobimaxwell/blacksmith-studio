import { useMemo } from 'react'
import { useProjectSessions } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { studioStanding } from '@/features/studio-panel'

/** How the person's studio chats on the project stand together, kept live. */
export function useStudioStanding(projectId: string) {
  const { sessions } = useProjectSessions(projectId, AGENT_SESSION_KIND)
  return useMemo(() => studioStanding(sessions), [sessions])
}
