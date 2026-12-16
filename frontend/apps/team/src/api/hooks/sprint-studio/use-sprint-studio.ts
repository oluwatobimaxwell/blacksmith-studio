import { sprintStudioRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** The sprint the plan is planning, a draft or one already committed. */
export function useSprintStudio(sprintId: string) {
  return useApiQuery({
    ...sprintStudioRetrieveOptions({ path: { sprint_id: sprintId } }),
    enabled: Boolean(sprintId),
  })
}
