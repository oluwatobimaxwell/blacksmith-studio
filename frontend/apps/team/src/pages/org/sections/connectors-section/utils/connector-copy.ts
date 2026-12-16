import type { AuthEnum, Connector } from '@blacksmith/api'
import { connectorToolsOn } from '@/features/connectors'

/** How a connector signs in, as the sign-in choice and its card name it. */
export const AUTH_LABEL: Record<AuthEnum, string> = {
  none: 'No sign-in',
  header: 'Shared credential',
  oauth: 'Each member signs in',
}

/** How many of a connector's tools the agent may call, in words. */
export function connectorToolsLine(connector: Pick<Connector, 'tools'>): string {
  return connectorToolsOn(connector.tools.filter((tool) => tool.setting === 'on').length, connector.tools.length)
}

/** How a connector signs in, under its name: said plainly for a shared credential. Its tools are counted beneath. */
export function connectorSignIn(connector: Pick<Connector, 'auth'>): string {
  if (connector.auth === 'header') return `${AUTH_LABEL.header}: everyone acts as one account`
  if (connector.auth === 'oauth') return `${AUTH_LABEL.oauth}: each chat acts as its owner`
  return AUTH_LABEL.none
}
