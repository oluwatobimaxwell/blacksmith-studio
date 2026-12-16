import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { CatalogueEntry, Connector } from '@blacksmith/api'

/** The badge on the last tile, for a server of your own. */
export const CUSTOM_SERVER_BADGE = { label: 'Your server', intent: 'neutral' } as const

/** How a built-in service signs in, as its tile says it. */
export function catalogueBadge(entry: Pick<CatalogueEntry, 'auth' | 'available'>): {
  label: string
  intent: BadgeIntent
} {
  if (!entry.available) return { label: 'Coming soon', intent: 'neutral' }
  return entry.auth === 'header' ? { label: 'API key', intent: 'primary' } : { label: 'No sign-in', intent: 'success' }
}

/** The built-in services a workspace has not connected yet, in the order the server lists them. */
export function servicesToAdd(
  entries: readonly CatalogueEntry[],
  connectors: readonly Pick<Connector, 'catalogue_key'>[],
): CatalogueEntry[] {
  const connected = new Set(connectors.map((connector) => connector.catalogue_key).filter(Boolean))
  return entries.filter((entry) => !connected.has(entry.key))
}
