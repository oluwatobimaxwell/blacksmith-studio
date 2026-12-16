import { useFailureToast } from '@blacksmith/common/hooks'
import { useStartProjectSession } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'

/** Starting a new, empty chat, shown once it is made. */
export function usePanelStart(projectId: string, select: (id: string) => void) {
  const failed = useFailureToast()
  const starting = useStartProjectSession(projectId, AGENT_SESSION_KIND)
  return {
    startNew: () =>
      starting.start({ onSuccess: (started) => select(started.id), onError: failed("Couldn't start a new chat") }),
    isStarting: starting.isPending,
  }
}
