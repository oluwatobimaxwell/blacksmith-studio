import pluralize from 'pluralize'
import type { ServersSummary } from '@blacksmith/api'

/** Where an environment deploys, in a line: "Main cluster · 3 servers, 1 offline". */
export interface ServersLine {
  text: string
  /** Some of its servers are offline. */
  isShort: boolean
}

/** Its infrastructure and servers, worded; null while it deploys nowhere. */
export function serversLine(servers: ServersSummary | null | undefined): ServersLine | null {
  if (!servers) return null
  const offline = servers.total - servers.online
  const count = servers.total === 0 ? 'no servers yet' : pluralize('server', servers.total, true)
  return {
    text: `${servers.infrastructure} · ${count}${offline > 0 ? `, ${offline} offline` : ''}`,
    isShort: offline > 0,
  }
}
