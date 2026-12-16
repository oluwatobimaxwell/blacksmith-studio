import { sprintStudioRetrieveQueryKey } from '@blacksmith/api'

export function sprintStudioKey(sprintId: string) {
  return sprintStudioRetrieveQueryKey({ path: { sprint_id: sprintId } })
}

/** Every project's drafts list. */
export function sprintDraftsKeyPrefix() {
  return [{ _id: 'projectsSprintStudioRetrieve' }] as const
}
