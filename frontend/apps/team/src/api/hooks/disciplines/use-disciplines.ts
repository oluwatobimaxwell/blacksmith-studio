import { organizationsDisciplinesListOptions, useApiQuery } from '@blacksmith/api'

/** Every discipline a workspace has, hidden ones too, with how many people hold each, as its Disciplines settings list them. */
export function useDisciplines(workspaceId: string) {
  return useApiQuery({
    ...organizationsDisciplinesListOptions({ path: { org_id: workspaceId } }),
    enabled: !!workspaceId,
  })
}
