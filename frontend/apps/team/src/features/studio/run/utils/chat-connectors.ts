import type { ProjectConnector, RunConnector } from '@blacksmith/api'
import { connectorToolsOn } from '@/features/connectors'

/** A connector as the chat lists it: its name and logo, how many of its tools are on when that is known, and, for
 *  one its members sign in to, whether you have. */
export interface ChatConnector {
  key: string
  name: string
  catalogueKey: string
  toolsOn: string
  /** The workspace connector, for signing in to it; null when it has since been removed. */
  id: string | null
  signsIn: boolean
  isConnected: boolean
}

function accountOf(connector: ProjectConnector | undefined): Pick<ChatConnector, 'id' | 'signsIn' | 'isConnected'> {
  return {
    id: connector?.id ?? null,
    signsIn: connector?.auth === 'oauth',
    isConnected: Boolean(connector?.is_connected),
  }
}

/** The connectors a chat's teammate can call. An open session's are the ones it loaded when it started, whatever the
 *  project's settings have become since; with none open, the project's that are on, and not off for the workspace. */
export function chatConnectors(
  project: readonly ProjectConnector[],
  session: readonly RunConnector[] | null,
): ChatConnector[] {
  if (session) {
    return session.map((connector) => {
      const known = project.find((each) => each.name === connector.name)
      return {
        key: connector.name,
        name: connector.name,
        catalogueKey: connector.catalogue_key,
        toolsOn: known ? connectorToolsOn(known.tools_on, known.tools_total) : '',
        ...accountOf(known),
      }
    })
  }
  return project
    .filter((connector) => connector.is_enabled && connector.workspace_enabled)
    .map((connector) => ({
      key: connector.id,
      name: connector.name,
      catalogueKey: connector.catalogue_key,
      toolsOn: connectorToolsOn(connector.tools_on, connector.tools_total),
      ...accountOf(connector),
    }))
}
