import {
  projectsConnectorsAccountDestroyMutation,
  projectsConnectorsListQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/** Sign out of a connector's service: your chats' agents can no longer call it as you. */
export function useDisconnectConnectorAccount(projectId: string) {
  return useApiMutation({
    ...projectsConnectorsAccountDestroyMutation(),
    invalidateKeys: [projectsConnectorsListQueryKey({ path: { project_id: projectId } })],
  })
}
