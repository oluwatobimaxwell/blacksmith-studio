import { projectsDocumentsThreadsPartialUpdateMutation, useApiMutation } from '@blacksmith/api'
import { artifactThreadsQueryKey } from './use-artifact-threads'

/** Resolves a thread, or opens it again. */
export function useResolveArtifactThread(documentId: string) {
  return useApiMutation({
    ...projectsDocumentsThreadsPartialUpdateMutation(),
    invalidateKeys: [artifactThreadsQueryKey(documentId)],
  })
}
