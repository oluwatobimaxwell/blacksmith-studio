import type { QueryKey } from '@tanstack/react-query'
import {
  organizationsInfrastructuresAttachCreateMutation,
  organizationsInfrastructuresCreateMutation,
  organizationsInfrastructuresListQueryKey,
  organizationsInfrastructuresMainCreateMutation,
  organizationsInfrastructuresNodesCreateMutation,
  organizationsInfrastructuresPartialUpdateMutation,
  organizationsMachinesCommandCreateMutation,
  organizationsMachinesCreateMutation,
  organizationsMachinesDestroyMutation,
  organizationsMachinesListQueryKey,
  organizationsMachinesPartialUpdateMutation,
  organizationsMachinesUpdateCreateMutation,
  useApiMutation,
} from '@blacksmith/api'

/** Both lists: an infrastructure shows its servers, so a change to either shows in both. */
const listKey = (orgId: string) => [
  organizationsMachinesListQueryKey({ path: { org_id: orgId } }),
  organizationsInfrastructuresListQueryKey({ path: { org_id: orgId } }),
]

/** Link a machine: it waits to join until the command given back is run on it. */
export function useLinkMachine(orgId: string) {
  return useApiMutation({ ...organizationsMachinesCreateMutation(), invalidateKeys: listKey(orgId) })
}

/** A fresh command for a machine that has not joined yet; the one before stops working. */
export function useMachineCommand(orgId: string) {
  return useApiMutation({ ...organizationsMachinesCommandCreateMutation(), invalidateKeys: listKey(orgId) })
}

export function useRenameMachine(orgId: string) {
  return useApiMutation({ ...organizationsMachinesPartialUpdateMutation(), invalidateKeys: listKey(orgId) })
}

/** Remove it: its agent takes itself off the machine. `alsoShownIn`: other lists it shows in, read again after. */
export function useRemoveMachine(orgId: string, alsoShownIn: QueryKey[] = []) {
  return useApiMutation({
    ...organizationsMachinesDestroyMutation(),
    invalidateKeys: [...listKey(orgId), ...alsoShownIn],
  })
}

/** Update its agent now: it replaces itself with the latest between deploys. */
export function useUpdateMachine(orgId: string) {
  return useApiMutation({ ...organizationsMachinesUpdateCreateMutation(), invalidateKeys: listKey(orgId) })
}

export function useRenameInfrastructure(orgId: string) {
  return useApiMutation({ ...organizationsInfrastructuresPartialUpdateMutation(), invalidateKeys: listKey(orgId) })
}

/** Make an infrastructure one project's own, or share it with the whole workspace again. */
export function useAttachInfrastructure(orgId: string) {
  return useApiMutation({ ...organizationsInfrastructuresAttachCreateMutation(), invalidateKeys: listKey(orgId) })
}

/** Add a server to an infrastructure: it waits to join until the command given back is run on it, then joins its
 *  swarm. */
export function useAddServer(orgId: string) {
  return useApiMutation({ ...organizationsInfrastructuresNodesCreateMutation(), invalidateKeys: listKey(orgId) })
}

/** Make another of an infrastructure's managers its main server: what is pinned to the main is copied there, and its
 *  addresses follow. */
export function useMakeMain(orgId: string) {
  return useApiMutation({ ...organizationsInfrastructuresMainCreateMutation(), invalidateKeys: listKey(orgId) })
}

/** Make an infrastructure, empty: servers are added to it after, and a project points its environments at it. */
export function useCreateInfrastructure(orgId: string) {
  return useApiMutation({ ...organizationsInfrastructuresCreateMutation(), invalidateKeys: listKey(orgId) })
}
