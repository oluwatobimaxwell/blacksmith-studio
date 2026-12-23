import { flowTicketBlockMutation, flowTicketUnblockMutation, useApiMutation } from '@blacksmith/api'
import { flowTicketKeys } from './ticket-keys'

/** Mark a Flow ticket blocked, with what blocks it. It keeps its stage and its place in the count. */
export function useFlowBlock(taskId: string) {
  return useApiMutation({ ...flowTicketBlockMutation(), invalidateKeys: flowTicketKeys(taskId) })
}

/** Clear a Flow ticket's block. */
export function useFlowUnblock(taskId: string) {
  return useApiMutation({ ...flowTicketUnblockMutation(), invalidateKeys: flowTicketKeys(taskId) })
}
