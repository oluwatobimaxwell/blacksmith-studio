import { studioSettingsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** The signed-in developer's studio settings in one workspace, for every ticket's studio there. */
export function useStudioSettings(workspaceId: string) {
  return useApiQuery({
    ...studioSettingsRetrieveOptions({ path: { org_id: workspaceId } }),
    enabled: Boolean(workspaceId),
  })
}
