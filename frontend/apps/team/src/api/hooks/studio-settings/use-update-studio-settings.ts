import { studioSettingsRetrieveQueryKey, studioSettingsUpdateMutation, useApiMutation } from '@blacksmith/api'

/** Save the signed-in developer's studio settings in one workspace. */
export function useUpdateStudioSettings(workspaceId: string) {
  return useApiMutation({
    ...studioSettingsUpdateMutation(),
    invalidateKeys: [studioSettingsRetrieveQueryKey({ path: { org_id: workspaceId } })],
  })
}
