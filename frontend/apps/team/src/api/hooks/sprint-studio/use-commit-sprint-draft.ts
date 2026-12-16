import { sprintStudioCommitCreateMutation, useApiMutation } from '@blacksmith/api'
import { sprintCountsQueryKeyPrefix, sprintsListQueryKeyPrefix } from '@/api/hooks/sprints'
import { sprintDraftsKeyPrefix } from './keys'
import { withVariables } from '../utils'

/** Make the draft a planned sprint: its tasks go to To do. */
export function useCommitSprintDraft(sprintId: string) {
  return useApiMutation({
    mutationFn: withVariables(sprintStudioCommitCreateMutation(), (_: void) => ({ path: { sprint_id: sprintId } })),
    invalidateKeys: [sprintDraftsKeyPrefix(), sprintsListQueryKeyPrefix(), sprintCountsQueryKeyPrefix()],
  })
}
