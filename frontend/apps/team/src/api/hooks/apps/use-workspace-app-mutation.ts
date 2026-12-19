import { organizationsAppsListQueryKey, useApiMutation, type UseApiMutationOptions } from '@blacksmith/api'

/** Every project's list of outside apps, whose tabs change with the workspace's apps. */
const PROJECT_APPS = [{ _id: 'projectsAppsList' }]
/** Every app's audit log, which records the change. */
const AUDITS = [{ _id: 'organizationsAppsAuditList' }]

/** Any change to a workspace's apps (uploading one, suspending, resuming or removing it), which reads the workspace's
 *  list, every project's and the audit logs again once it is done, so open studios add or drop the tab. `options` is the generated
 *  mutation's. */
export function useWorkspaceAppMutation<TData, TVariables, TContext>(
  workspaceId: string,
  options: UseApiMutationOptions<TData, TVariables, TContext>,
) {
  return useApiMutation({
    ...options,
    invalidateKeys: [organizationsAppsListQueryKey({ path: { org_id: workspaceId } }), PROJECT_APPS, AUDITS],
  })
}
