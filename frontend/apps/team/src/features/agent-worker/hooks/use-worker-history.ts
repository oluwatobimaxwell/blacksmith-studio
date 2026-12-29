import { useMemo } from 'react'
import { useChatHistory, type ChatTarget } from '@/api/hooks/chat'
import { useLiveRunMessages, useLiveRuns, type RunScope } from '@/api/ws-v2'
import { withinHistory } from '../utils/within-history'

/** A chat's turns and messages as loaded, oldest first, kept up to date as the socket tells of them; a live one older
 *  than what is loaded waits for its page, so none shows apart from its history. */
export function useWorkerHistory(projectId: string, target: ChatTarget, scope: RunScope) {
  const history = useChatHistory(target)
  const liveRuns = useLiveRuns(projectId, scope, history.runs)
  const liveMessages = useLiveRunMessages(projectId, scope, history.messages)
  const runs = useMemo(
    () => withinHistory(liveRuns, history.runs, history.start),
    [liveRuns, history.runs, history.start],
  )
  const messages = useMemo(
    () => withinHistory(liveMessages, history.messages, history.start),
    [liveMessages, history.messages, history.start],
  )
  return { runs, messages, isLoading: history.isLoading, older: history.older }
}
