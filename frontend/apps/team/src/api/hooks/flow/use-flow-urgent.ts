import { flowTicketNotUrgentMutation, flowTicketUrgentMutation, useApiMutation } from '@blacksmith/api'
import { flowTicketKeys } from './ticket-keys'

/** Mark a Flow ticket urgent: one at a time on a board, by somebody who plans its work. */
export function useFlowUrgent(taskId: string) {
  return useApiMutation({ ...flowTicketUrgentMutation(), invalidateKeys: flowTicketKeys(taskId) })
}

/** Clear a Flow ticket's urgency. */
export function useFlowNotUrgent(taskId: string) {
  return useApiMutation({ ...flowTicketNotUrgentMutation(), invalidateKeys: flowTicketKeys(taskId) })
}
