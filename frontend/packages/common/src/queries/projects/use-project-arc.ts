import { projectsArcRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Latest project arc — the EM's long-view narrative for the
 * apprenticeship. Returns `null` when no arc exists yet (the backend
 * serves 204; the generated client surfaces that as `undefined`
 * data). Typical pre-arc state: the user accepted the plan but the
 * post-accept background job hasn't completed yet.
 */
export function useProjectArc(projectId: string | undefined) {
  return useApiQuery({
    ...projectsArcRetrieveOptions({ path: { id: projectId ?? '' } }),
    enabled: !!projectId,
  })
}
