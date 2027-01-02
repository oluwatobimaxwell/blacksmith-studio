import { flowTicketStopWaitingMutation, useApiMutation } from '@blacksmith/api'
import { flowTicketKeys } from './ticket-keys'

/** Stop a Flow ticket waiting for room in a stage: whoever asked for the move, or somebody who plans its work. */
export function useFlowStopWaiting(taskId: string) {
  return useApiMutation({ ...flowTicketStopWaitingMutation(), invalidateKeys: flowTicketKeys(taskId) })
}
