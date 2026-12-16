import { deploymentsEnvironmentsListQueryKey } from '@blacksmith/api'
import { projectEnvironmentQueryKeys } from './use-deploy-targets'

/** What a branch deployed or taken down shows in: each branch's record, and the project's environments. */
export function branchQueryKeys(projectId: string) {
  return [
    deploymentsEnvironmentsListQueryKey({ path: { project_id: projectId } }),
    ...projectEnvironmentQueryKeys(projectId),
  ]
}
