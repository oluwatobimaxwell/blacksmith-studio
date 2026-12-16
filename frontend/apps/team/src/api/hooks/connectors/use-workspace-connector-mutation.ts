import { organizationsConnectorsListQueryKey, useApiMutation, type UseApiMutationOptions } from '@blacksmith/api'

/** Any change to a workspace's connectors (adding, changing, removing one, a tool's setting), which reads the list
 *  again once it is done. `options` is the generated mutation's. */
export function useWorkspaceConnectorMutation<TData, TVariables, TContext>(
  workspaceId: string,
  options: UseApiMutationOptions<TData, TVariables, TContext>,
) {
  return useApiMutation({
    ...options,
    invalidateKeys: [organizationsConnectorsListQueryKey({ path: { org_id: workspaceId } })],
  })
}
