import { projectsSprintStudioCreateMutation, useApiMutation } from '@blacksmith/api'
import { sprintDraftsKeyPrefix } from './keys'
import { withVariables } from '../utils'

/** Start planning a new sprint. */
export function useOpenSprintDraft(projectId: string) {
  return useApiMutation({
    mutationFn: withVariables(projectsSprintStudioCreateMutation(), (_: void) => ({ path: { project_id: projectId } })),
    invalidateKeys: [sprintDraftsKeyPrefix()],
  })
}
