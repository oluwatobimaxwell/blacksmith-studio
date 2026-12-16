import { projectSessionsArtifactStopCreateMutation, useApiMutation } from '@blacksmith/api'

/** Stops the agent's turns on what was asked from inside an artifact; what it wrote stays. */
export function useStopAgentInArtifact() {
  const mutation = useApiMutation(projectSessionsArtifactStopCreateMutation())
  return { stop: (documentId: string) => mutation.mutate({ body: { document: documentId } }) }
}
