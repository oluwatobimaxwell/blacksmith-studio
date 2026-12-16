import { projectsMembersListOptions, useApiQuery } from '@blacksmith/api'

/** Active roster of a project, visible to any member. */
export function useProjectMembers(projectId: string | undefined) {
  return useApiQuery({
    ...projectsMembersListOptions({ path: { id: projectId ?? '' } }),
    enabled: Boolean(projectId),
  })
}
