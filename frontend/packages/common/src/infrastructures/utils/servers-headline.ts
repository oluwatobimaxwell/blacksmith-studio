import pluralize from 'pluralize'
import { serversSummary } from './servers-summary'
import type { ServerTile } from './server-tiles'

/** An environment's servers in a heading and a line: how they stand, then how many there are and which one is main. */
export function serversHeadline(
  tiles: readonly Pick<ServerTile, 'node' | 'line'>[],
  mainId: string | null,
): { title: string; line: string } {
  const main = tiles.find((tile) => tile.node.id === mainId)?.node.name
  return {
    title: serversSummary(tiles).line,
    line: [pluralize('server', tiles.length, true), main && tiles.length > 1 ? `${main} is the main one` : null]
      .filter(Boolean)
      .join(' · '),
  }
}
