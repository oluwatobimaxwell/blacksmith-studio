import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import type { TaskRun } from '@blacksmith/api'
import { useChatRunActions, type ChatTarget } from '@/api/hooks/chat'
import { useStableCallback } from '@/shared/hooks'
import { isEnding, isReplying, isSessionLive } from '../../conversation/utils/run-activity'

interface Args {
  target: ChatTarget
  run: TaskRun | null
}

/**
 * The session's controls, as the CLI has them: stopping the reply under way
 * while the session stays open, and ending the session to free its sandbox;
 * and asking again now for a machine when every one was busy.
 */
export function useRunControls({ target, run }: Args) {
  const toast = useToast()
  const actions = useChatRunActions(target)
  const confirmEnd = useDisclosure()
  const interrupt = useStableCallback(() =>
    actions.interrupt({
      onError: (error) => toast({ intent: 'danger', title: 'Could not stop the reply', description: error.message }),
    }),
  )

  return {
    /** A session is open in this chat. */
    isLive: isSessionLive(run),
    /** The connectors the open session loaded, or null with none open. */
    sessionConnectors: isSessionLive(run) ? (run?.connectors ?? []) : null,
    /** The teammate is answering right now, and not on its way out. */
    isReplying: isReplying(run) && !isEnding(run),
    isInterrupting: actions.isInterrupting,
    /** From the click until the session has ended: its reply stopping and its work being saved. */
    isEnding: actions.isStopping || isEnding(run),
    isTryingAgain: actions.isRetrying,
    confirmEnd,
    interrupt,
    tryAgain: () =>
      actions.retry({
        onError: (error) => toast({ intent: 'danger', title: 'Could not try again', description: error.message }),
      }),
    endSession: () =>
      actions.stop({
        onSuccess: () => confirmEnd.onClose(),
        onError: (error) => {
          confirmEnd.onClose()
          toast({ intent: 'danger', title: 'Could not end the session', description: error.message })
        },
      }),
  }
}

export type RunControls = ReturnType<typeof useRunControls>
