import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'

/**
 * What one command of a run wrote, as the server has it: all of it once the command finished, what it had written so
 * far while it runs. `isFinal` copies are read once and kept; the two are cached apart.
 */
export function useChatRunOutput(target: ChatTarget, runId: string, ref: string, isFinal: boolean) {
  const api = chatEndpoints(target)
  const step = { run_id: runId, ref }
  return useApiQuery({
    enabled: Boolean(runId && ref),
    queryKey: [...api.outputKey(step), isFinal ? 'final' : 'so-far'],
    staleTime: isFinal ? Infinity : 0,
    queryFn: ({ signal }) => api.output(step, signal),
  })
}
