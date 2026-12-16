import { SERVER_STATE_LINES, type ServerTile } from './server-tiles'

/** How a server stands, as a colour. */
export type ServerIntent = 'success' | 'warning' | 'danger'

/** One server as the summary lists it: its name, its address while online or else how it stands, and its colour. */
export interface ServerRow {
  id: string
  name: string
  line: string
  intent: ServerIntent
}

/** An environment's servers: how they stand in a line and its colour (none when it has none), then the first few,
 *  the worst first, and how many more. */
export interface ServersSummary {
  line: string
  intent: ServerIntent | null
  rows: ServerRow[]
  more: number
}

/** The most servers listed by name. */
const LISTED = 3
const STATE_INTENTS: Record<string, ServerIntent> = { online: 'success', waiting: 'warning', offline: 'danger' }
const STATE_ORDER: Record<string, number> = { offline: 0, waiting: 1, online: 2 }

function rowOf(tile: Pick<ServerTile, 'node' | 'line'>): ServerRow {
  return {
    id: tile.node.id,
    name: tile.node.name,
    line: tile.line,
    intent: STATE_INTENTS[tile.node.state] ?? 'warning',
  }
}

function lineOf(tiles: readonly Pick<ServerTile, 'node'>[]): Pick<ServersSummary, 'line' | 'intent'> {
  const [only] = tiles
  if (!only) return { line: 'No servers yet', intent: null }
  if (tiles.length === 1)
    return {
      line: SERVER_STATE_LINES[only.node.state] ?? only.node.state,
      intent: STATE_INTENTS[only.node.state] ?? 'warning',
    }
  const count = (state: string) => tiles.filter((tile) => tile.node.state === state).length
  const offline = count('offline')
  const waiting = count('waiting')
  if (offline) return { line: `${offline} of ${tiles.length} offline`, intent: 'danger' }
  if (waiting) return { line: `${waiting} of ${tiles.length} waiting to connect`, intent: 'warning' }
  return { line: `All ${tiles.length} online`, intent: 'success' }
}

/** How an environment's servers stand, as its sidebar card shows them. */
export function serversSummary(tiles: readonly Pick<ServerTile, 'node' | 'line'>[]): ServersSummary {
  const worstFirst = [...tiles].sort((a, b) => (STATE_ORDER[a.node.state] ?? 1) - (STATE_ORDER[b.node.state] ?? 1))
  return { ...lineOf(tiles), rows: worstFirst.slice(0, LISTED).map(rowOf), more: Math.max(0, tiles.length - LISTED) }
}
