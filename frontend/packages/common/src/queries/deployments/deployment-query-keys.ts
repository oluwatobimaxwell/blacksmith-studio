import {
  deploymentsEnvironmentsDeploymentsListQueryKey,
  deploymentsEnvironmentsListQueryKey,
  deploymentsEnvironmentsVariablesRetrieveQueryKey,
  deploymentsSetupRetrieveQueryKey,
} from '@blacksmith/api'

/** Everything a deploy can change: the environments, their history and whether their variables are out of date. */
export function deploymentQueryKeys(projectId: string, environmentId: string) {
  return [
    deploymentsEnvironmentsListQueryKey({ path: { project_id: projectId } }),
    deploymentsEnvironmentsDeploymentsListQueryKey({ path: { project_id: projectId, id: environmentId } }),
    deploymentsEnvironmentsVariablesRetrieveQueryKey({ path: { project_id: projectId, id: environmentId } }),
  ]
}

export function deploySetupQueryKeys(projectId: string) {
  return [
    deploymentsSetupRetrieveQueryKey({ path: { project_id: projectId } }),
    deploymentsEnvironmentsListQueryKey({ path: { project_id: projectId } }),
  ]
}
