import { projectsDocumentsThreadsCreateMutation, useApiMutation } from '@blacksmith/api'
import { artifactThreadsQueryKey } from './use-artifact-threads'

/** Opens a comment thread on part of an artifact. */
export function useOpenArtifactThread(documentId: string) {
  return useApiMutation({
    ...projectsDocumentsThreadsCreateMutation(),
    invalidateKeys: [artifactThreadsQueryKey(documentId)],
  })
}
