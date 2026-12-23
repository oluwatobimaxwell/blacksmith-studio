import {
  flowBoardRetrieveQueryKey,
  flowSettingsRetrieveOptions,
  flowSettingsRetrieveQueryKey,
  flowSettingsUpdateMutation,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'

/** A Flow project's settings: the limits fixed on its stages. */
export function useFlowSettings(projectId: string | undefined) {
  return useApiQuery({
    ...flowSettingsRetrieveOptions({ path: { project_id: projectId ?? '' } }),
    enabled: !!projectId,
  })
}

/** Change a Flow project's settings, by somebody who plans its work. Its board's limits change with them. */
export function useUpdateFlowSettings(projectId: string) {
  return useApiMutation({
    ...flowSettingsUpdateMutation(),
    invalidateKeys: [
      flowSettingsRetrieveQueryKey({ path: { project_id: projectId } }),
      flowBoardRetrieveQueryKey({ path: { project_id: projectId } }),
    ],
  })
}
