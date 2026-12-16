import { projectSessionsArtifactCreateMutation, useApiMutation, type TaskMessage } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'

/** Asks the agent from inside an artifact, in the person's chat for it that is never shown: the agent works on the
 *  artifact, answering its comments in their threads. */
export function useAskInArtifact() {
  const mutation = useApiMutation(projectSessionsArtifactCreateMutation())
  return {
    ask: (documentId: string, body: string, callbacks?: Callbacks<TaskMessage>) =>
      mutation.mutate({ body: { document: documentId, body } }, callbacks),
  }
}
