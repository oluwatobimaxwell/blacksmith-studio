import { useMemo } from 'react'
import { chatScope, type ChatTarget } from '@/api/hooks/chat'
import { useTaskLiveMessages } from './use-task-live-messages'
import { lastTaskEvent } from './utils/last-task-event'

/** How the save with `saveId` went, once the worker has said; null before, or with no save on its way. */
export function useLiveFileSave(projectId: string, target: ChatTarget, saveId: string | null) {
  const scope = useMemo(() => chatScope(target), [target])
  const messages = useTaskLiveMessages(projectId, scope)
  return useMemo(
    () => (saveId ? lastTaskEvent(messages, 'file_saved', scope, (event) => event.save_id === saveId) : null),
    [messages, scope, saveId],
  )
}
