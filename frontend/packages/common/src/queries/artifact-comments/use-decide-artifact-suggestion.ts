import { projectsDocumentsThreadsSuggestionsPartialUpdateMutation, useApiMutation } from '@blacksmith/api'
import { artifactThreadsQueryKey } from './use-artifact-threads'

/** Accepts or rejects a suggested change; accepting resolves its thread. */
export function useDecideArtifactSuggestion(documentId: string) {
  return useApiMutation({
    ...projectsDocumentsThreadsSuggestionsPartialUpdateMutation(),
    invalidateKeys: [artifactThreadsQueryKey(documentId)],
  })
}
