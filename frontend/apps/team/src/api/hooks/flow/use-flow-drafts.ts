import { useEffect, useMemo } from 'react'
import {
  flowTicketDraftApproveMutation,
  flowTicketDraftWriteMutation,
  flowTicketDraftsOptions,
  flowTicketDraftsQueryKey,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'
import { isFlowDraftOf, useSprintChannel } from '@blacksmith/common/live'
import { flowTicketKeys } from './ticket-keys'

/** A Flow ticket's intent and spec, in the order they are drafted, with who approved each: read again each time the
 *  project's channel says one was written or approved. */
export function useFlowDrafts(projectId: string | undefined, taskId: string, enabled: boolean) {
  const query = useApiQuery({ ...flowTicketDraftsOptions({ path: { task_id: taskId } }), enabled: enabled && !!taskId })
  const messages = useSprintChannel(enabled ? (projectId ?? '') : '')
  const changes = useMemo(() => {
    const matches = isFlowDraftOf(taskId)
    return messages.filter((message) => message.data && matches(message.data)).length
  }, [messages, taskId])
  const { refetch } = query

  useEffect(() => {
    if (changes > 0) void refetch()
  }, [changes, refetch])

  return query
}

/** Approve a Flow ticket's intent or spec, by its owner or whoever manages the project. */
export function useApproveFlowDraft(taskId: string) {
  return useApiMutation({
    ...flowTicketDraftApproveMutation(),
    invalidateKeys: [...flowTicketKeys(taskId), flowTicketDraftsQueryKey({ path: { task_id: taskId } })],
  })
}

/** Write a Flow ticket's intent or spec, while the ticket is in that part's stage. */
export function useWriteFlowDraft(taskId: string) {
  return useApiMutation({
    ...flowTicketDraftWriteMutation(),
    invalidateKeys: [...flowTicketKeys(taskId), flowTicketDraftsQueryKey({ path: { task_id: taskId } })],
  })
}
