import { useMemo } from 'react'
import { sentTask, useTicketLiveMessages } from '@blacksmith/common/live'

/** The pull requests the chat's tickets have, as the project's channel last told them: a key that changes when one
 *  of them is given one or loses it. */
export function useLiveTicketPulls(projectId: string, taskIds: readonly string[]): string {
  const messages = useTicketLiveMessages(projectId)
  return useMemo(
    () => taskIds.map((id) => `${id}:${sentTask(messages, id)?.github_pr_number ?? ''}`).join(','),
    [messages, taskIds],
  )
}
