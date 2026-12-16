import {
  previewsVariablesCreateMutation,
  previewsVariablesDestroyMutation,
  previewsVariablesImportCreateMutation,
  previewsVariablesRetrieveQueryKey,
  previewsVariablesPartialUpdateMutation,
  useApiMutation,
} from '@blacksmith/api'
import type { QueryKey } from '@tanstack/react-query'

/** The preview's list, and any other list showing the same variables: an environment's, for Compose ones. */
function variableKeys(projectId: string, alsoShownIn: QueryKey[]) {
  return [previewsVariablesRetrieveQueryKey({ path: { project_id: projectId } }), ...alsoShownIn]
}

export function useCreatePreviewVariable(projectId: string) {
  return useApiMutation({ ...previewsVariablesCreateMutation(), invalidateKeys: variableKeys(projectId, []) })
}

export function useUpdatePreviewVariable(projectId: string, alsoShownIn: QueryKey[] = []) {
  return useApiMutation({
    ...previewsVariablesPartialUpdateMutation(),
    invalidateKeys: variableKeys(projectId, alsoShownIn),
  })
}

export function useDeletePreviewVariable(projectId: string, alsoShownIn: QueryKey[] = []) {
  return useApiMutation({ ...previewsVariablesDestroyMutation(), invalidateKeys: variableKeys(projectId, alsoShownIn) })
}

/** Add or update many from the text of a `.env` file. */
export function useImportPreviewVariables(projectId: string) {
  return useApiMutation({ ...previewsVariablesImportCreateMutation(), invalidateKeys: variableKeys(projectId, []) })
}
