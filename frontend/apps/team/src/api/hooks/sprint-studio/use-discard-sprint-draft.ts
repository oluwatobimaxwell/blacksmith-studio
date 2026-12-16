import { sprintStudioDestroyMutation, useApiMutation } from '@blacksmith/api'
import { sprintDraftsKeyPrefix } from './keys'
import { withVariables } from '../utils'

/** Throw the draft away, with its tasks. */
export function useDiscardSprintDraft(sprintId: string) {
  return useApiMutation({
    mutationFn: withVariables(sprintStudioDestroyMutation(), (_: void) => ({ path: { sprint_id: sprintId } })),
    invalidateKeys: [sprintDraftsKeyPrefix()],
  })
}
