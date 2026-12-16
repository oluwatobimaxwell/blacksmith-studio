import {
  organizationsConnectorsDestroyMutation,
  organizationsConnectorsPartialUpdateMutation,
  organizationsConnectorsRefreshCreateMutation,
  organizationsConnectorsToolsPartialUpdateMutation,
  parseApiError,
  type Connector,
} from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useWorkspaceConnectorMutation } from '@/api/hooks/connectors'
import { connectorPath } from '../utils'

/** What can be done to a connector from its card, each saying in a toast when the server refuses. */
export function useConnectorActions(workspaceId: string) {
  const toast = useToast()
  const change = useWorkspaceConnectorMutation(workspaceId, organizationsConnectorsPartialUpdateMutation())
  const refresh = useWorkspaceConnectorMutation(workspaceId, organizationsConnectorsRefreshCreateMutation())
  const remove = useWorkspaceConnectorMutation(workspaceId, organizationsConnectorsDestroyMutation())
  const setTool = useWorkspaceConnectorMutation(workspaceId, organizationsConnectorsToolsPartialUpdateMutation())
  const failed = (title: string) => ({
    onError: (error: unknown) => toast({ intent: 'danger', title, description: parseApiError(error).message }),
  })
  const path = (connector: Connector) => connectorPath(workspaceId, connector)
  return {
    refresh: (connector: Connector) => refresh.mutate({ path: path(connector) }, failed('Could not list its tools')),
    setEnabled: (connector: Connector, enabled: boolean) =>
      change.mutate({ path: path(connector), body: { is_enabled: enabled } }, failed('Could not change the connector')),
    setTool: (connector: Connector, tool: string, on: boolean) =>
      setTool.mutate(
        { path: path(connector), body: { tool, setting: on ? 'on' : 'off' } },
        failed('Could not change the tool'),
      ),
    remove: (connector: Connector) =>
      remove.mutate({ path: path(connector) }, failed('Could not remove the connector')),
    isRefreshing: refresh.isPending,
    isRemoving: remove.isPending,
  }
}

export type ConnectorActions = ReturnType<typeof useConnectorActions>
