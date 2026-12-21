import { useFailureToast } from '@blacksmith/common/hooks'
import { useStartProjectSession } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { useStableCallback } from '@/shared/hooks'
import { draftActions, useStudioGo } from '@/stores'

/** Going to the studio from a plain chat: a new studio chat that remembers the plain chat it came from, with the brief
 *  waiting in its box for the person to send, and the studio open on it. */
export function useGoToStudio(projectId: string, originChatId: string | null) {
  const failed = useFailureToast()
  const starting = useStartProjectSession(projectId, AGENT_SESSION_KIND)
  const open = useStudioGo()
  const go = useStableCallback((brief: string = '') =>
    starting.start(
      { originChatId },
      {
        onSuccess: (session) => {
          if (brief) draftActions.set(session.id, brief)
          open(session.id)
        },
        onError: failed("Couldn't open the studio"),
      },
    ),
  )
  return { go, isGoing: starting.isPending }
}

export type GoToStudio = ReturnType<typeof useGoToStudio>
