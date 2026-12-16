import { deploymentsEnvironmentsListOptions, useApiQuery, type Environment } from '@blacksmith/api'
import { useLiveEnvironmentList } from './use-live-environment-list'

/** The project's environments, one per branch for features, each with its newest deploy and how what it serves runs,
 *  kept as they stand by the project's channel. */
export function useEnvironments(projectId: string | undefined) {
  const options = deploymentsEnvironmentsListOptions({ path: { project_id: projectId ?? '' } })
  const query = useApiQuery({ ...options, enabled: !!projectId })
  useLiveEnvironmentList<Environment>(projectId ?? '', options.queryKey)
  return query
}
