import { projectsCodebaseAccessProbeCreateMutation, useApiMutation, type CodebaseProbeResult } from '@blacksmith/api'

export type { CodebaseProbeResult }

/**
 * Fire the real list_dir tool against the project's repo root —
 * same code path the chat agent walks. A green response is a real
 * end-to-end "yes the agent can read this repo"; a red one carries
 * the typed reason ('no_repo_connected', 'sandbox_not_built_yet',
 * …) so the FE can render an honest hint.
 */
export function useProbeCodebaseAccess(_projectId: string | undefined) {
  return useApiMutation({
    ...projectsCodebaseAccessProbeCreateMutation(),
    // No invalidate — probe doesn't change persisted state. The
    // mutation result IS the test result; the FE renders it inline.
  })
}
