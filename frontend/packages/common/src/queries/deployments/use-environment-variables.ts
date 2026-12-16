import { deploymentsEnvironmentsVariablesRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** The project's shared variables, this environment's own, and whether they changed since it went live. */
export function useEnvironmentVariables(projectId: string, environmentId: string | undefined) {
  return useApiQuery({
    ...deploymentsEnvironmentsVariablesRetrieveOptions({ path: { project_id: projectId, id: environmentId ?? '' } }),
    enabled: !!projectId && !!environmentId,
  })
}
