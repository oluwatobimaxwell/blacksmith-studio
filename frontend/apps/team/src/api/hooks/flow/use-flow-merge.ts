import { tasksPrMergeCreateMutation, useApiMutation } from '@blacksmith/api'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** Merge a ticket's pull request as the person, which finishes the ticket. On Flow only a Deploy ticket merges; the
 *  refusal says why it may not yet. */
export function useFlowMerge() {
  return useApiMutation({ ...tasksPrMergeCreateMutation(), invalidateKeys: taskInvalidationKeys() })
}
