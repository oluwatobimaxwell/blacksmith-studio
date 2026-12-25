/** What is shown beside the chat: the details, the tabs, the tabs the full width with the chat folded away, or
 *  nothing. */
export type StudioSide = 'details' | 'pane' | 'full' | 'none'

/** The sides a chat's view names. The full width is also kept in this browser for every tab; a chat's view names it
 *  when the chat was opened on a page from outside the studio, to be read before the chat. */
const PLACED_SIDES: readonly StudioSide[] = ['details', 'pane', 'full', 'none']

/** The side a tab move leaves: the full width kept, else the tabs' own. */
export const sideAfterMove = (side: string) => (side === 'full' ? side : '')

/** The side a chat's view names, or `fallback` for none, or one the studio does not have. The tabs are the full width
 *  wherever they are shown, while `isFull`. */
export function studioSideOf(value: string, fallback: StudioSide, isFull: boolean): StudioSide {
  const side = PLACED_SIDES.find((placed) => placed === value) ?? fallback
  return side === 'pane' && isFull ? 'full' : side
}

/** What is beside a chat as it is shown: nothing before anything is said in it, whatever was left open, so a new chat
 *  is its composer alone; the chat's own side once it has begun. */
export const shownSide = (side: StudioSide, isUnstarted: boolean): StudioSide => (isUnstarted ? 'none' : side)

/** The tabs are shown, beside the chat or the full width. */
export const isPaneShown = (side: StudioSide) => side === 'pane' || side === 'full'
