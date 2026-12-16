import pluralize from 'pluralize'
import type { ChatConnector } from './chat-connectors'

/** How many of the connectors you sign in to yourself are waiting for you to, in words; empty when none are. */
export function connectorsSummary(connectors: readonly ChatConnector[]): string {
  const waiting = connectors.filter((each) => each.signsIn && each.id && !each.isConnected).length
  return waiting ? `${pluralize('sign-in', waiting, true)} needed` : ''
}
