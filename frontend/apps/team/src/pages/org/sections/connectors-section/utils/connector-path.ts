import type { Connector } from '@blacksmith/api'

/** The path parameters that name one of a workspace's connectors. */
export function connectorPath(workspaceId: string, connector: Pick<Connector, 'id'>) {
  return { org_id: workspaceId, connector_id: connector.id }
}
