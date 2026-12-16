import { useApiMutation } from '@blacksmith/api'
import { track } from '@/shared/measurement'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'

interface Callbacks {
  onSuccess?: () => void
  onError?: (error: Error) => void
}

/**
 * The session's controls on the server, as the CLI has them: stop the reply under way (the session stays open), end
 * the session (unpushed changes are saved to the branch first), and ask again now for a machine.
 */
export function useChatRunActions(target: ChatTarget) {
  const api = chatEndpoints(target)
  const interrupt = useApiMutation({ mutationFn: () => api.interrupt(), invalidateKeys: api.invalidates })
  const stop = useApiMutation({ mutationFn: () => api.stop(), invalidateKeys: api.invalidates })
  const retry = useApiMutation({ mutationFn: () => api.retry(), invalidateKeys: api.invalidates })

  return {
    interrupt: (cbs?: Callbacks) => interrupt.mutate(undefined, cbs),
    stop: (cbs?: Callbacks) =>
      stop.mutate(undefined, {
        ...cbs,
        onSuccess: () => {
          if (target.kind === 'task') track('task_run_stopped', { task: target.taskId })
          cbs?.onSuccess?.()
        },
      }),
    retry: (cbs?: Callbacks) => retry.mutate(undefined, cbs),
    isInterrupting: interrupt.isPending,
    isStopping: stop.isPending,
    isRetrying: retry.isPending,
  }
}
