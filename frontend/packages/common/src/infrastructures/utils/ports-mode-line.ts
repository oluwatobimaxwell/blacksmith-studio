import type { PortRow } from './port-pairs'
import { portsModeOption } from './ports-mode-options'
import type { ServerPortPreview } from './server-port-preview'
import type { PortsMode } from './service-edit-values'

/** Its own rows as the ports it opens, those with a server port only. */
export function ownPortPreview(rows: readonly PortRow[]): ServerPortPreview[] {
  return rows
    .filter((row) => row.published.trim())
    .map((row) => ({ server: row.published.trim(), container: Number(row.target) }))
}

/** Where its ports on the server come from and which they are, in one line: `Automatic: given at deploy → 5173`. */
export function portsModeLine(mode: PortsMode, ports: readonly ServerPortPreview[]): string {
  const opened = ports.map((port) => `${port.server.toLowerCase()} → ${port.container}`).join(', ')
  return `${portsModeOption(mode).title}: ${opened || 'none'}`
}
