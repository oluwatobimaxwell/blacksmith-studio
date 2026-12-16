import {
  organizationsMembersWorkListQueryKey,
  organizationsDisciplinesListQueryKey,
  useApiMutation,
  type UseApiMutationOptions,
} from '@blacksmith/api'

/** Any change to a workspace's disciplines (adding, changing, hiding, deleting one), which reads the list again once it is
 *  done, with the members whose disciplines it moved. `options` is the generated mutation's. */
export function useDisciplineMutation<TData, TVariables, TContext>(
  workspaceId: string,
  options: UseApiMutationOptions<TData, TVariables, TContext>,
) {
  return useApiMutation({
    ...options,
    invalidateKeys: [
      organizationsDisciplinesListQueryKey({ path: { org_id: workspaceId } }),
      organizationsMembersWorkListQueryKey({ path: { org_id: workspaceId } }),
    ],
  })
}
