import { useWorkspaceConnectors } from '@/api/hooks/connectors'
import { servicesToAdd } from '../utils'
import { useAddConnectorFlow } from './use-add-connector-flow'
import { useConnectorActions } from './use-connector-actions'

/** The Connectors page: what the workspace has connected, what it could connect next, and the ways to. */
export function useConnectorsSection(workspaceId: string) {
  const connectors = useWorkspaceConnectors(workspaceId)
  const flow = useAddConnectorFlow(workspaceId)
  const connected = connectors.data ?? []
  return {
    isLoading: connectors.isLoading,
    connected,
    toAdd: servicesToAdd(flow.entries, connected),
    flow,
    actions: useConnectorActions(workspaceId),
  }
}
