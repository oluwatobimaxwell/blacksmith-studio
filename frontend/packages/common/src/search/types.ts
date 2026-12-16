import type { SearchHit } from '../queries/search'
import type { PaletteCommand } from './commands'

/**
 * The least a row needs to render and open.
 *
 * Result rows and recent rows are the same row: a recent is a hit you
 * already opened, minus the ranking. Typing it this way lets one
 * keyboard cursor walk both, so the empty palette is navigable
 * instead of being a dead surface you have to reach for the mouse in.
 */
export type RowHit = Pick<SearchHit, 'id' | 'kind' | 'title' | 'trail'> & Partial<SearchHit>

/**
 * One entry in the list the cursor walks.
 *
 * Commands and hits share the cursor for the same reason recents and
 * results do: the reader is pressing ↓ and ↵, and which of the three
 * they land on is not a distinction the keyboard should have.
 */
export type PaletteItem =
  { type: 'command'; key: string; command: PaletteCommand } | { type: 'hit'; key: string; hit: RowHit }
