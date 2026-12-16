import type { ProjectConnector } from '@blacksmith/api'
import { connectorToolsOn } from '@/features/connectors'

/** What a connector gives the project's agents, in a line. */
export function projectConnectorLine(connector: ProjectConnector): string {
  return `${connectorToolsOn(connector.tools_on, connector.tools_total)} · ${connector.url}`
}
