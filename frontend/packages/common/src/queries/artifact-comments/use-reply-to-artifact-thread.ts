import { projectsDocumentsThreadsRepliesCreateMutation, useApiMutation } from '@blacksmith/api'
import { artifactThreadsQueryKey } from './use-artifact-threads'

/** Adds a person's reply to a thread. */
export function useReplyToArtifactThread(documentId: string) {
  return useApiMutation({
    ...projectsDocumentsThreadsRepliesCreateMutation(),
    invalidateKeys: [artifactThreadsQueryKey(documentId)],
  })
}
