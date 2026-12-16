import { useApiQuery, type TaskPrFile } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'

/**
 * The file an edit step left, read back from the run's sandbox the moment the edit landed. Null for a step that kept
 * no copy. While the run goes on, no copy may only mean the edit has not landed yet, so that answer is asked again.
 */
export function useChatRunFile(target: ChatTarget, runId: string, ref: string, isRunLive: boolean) {
  const api = chatEndpoints(target)
  const step = { run_id: runId, ref }
  return useApiQuery<TaskPrFile | null>({
    enabled: Boolean(runId && ref),
    queryKey: [...api.fileKey(step), isRunLive ? 'live' : 'final'],
    staleTime: ({ state }) => (isRunLive && state.data === null ? 0 : Infinity),
    queryFn: async ({ signal }) => {
      const { data, status, error } = await api.file(step, signal)
      if (status === 404) return null
      if (error) throw error
      return data ?? null
    },
  })
}
