/** What is shown beside the chat: the details, the tabs, the tabs the full width with the chat folded away, or
 *  nothing. */
export type StudioSide = 'details' | 'pane' | 'full' | 'none'

/** The sides a chat's view names; the full width is not one, but kept in this browser for every tab. */
const PLACED_SIDES: readonly StudioSide[] = ['details', 'pane', 'none']

/** The side a chat's view names, or `fallback` for none, or one the studio does not have. The tabs are the full width
 *  wherever they are shown, while `isFull`. */
export function studioSideOf(value: string, fallback: StudioSide, isFull: boolean): StudioSide {
  const side = PLACED_SIDES.find((placed) => placed === value) ?? fallback
  return side === 'pane' && isFull ? 'full' : side
}

/** The tabs are shown, beside the chat or the full width. */
export const isPaneShown = (side: StudioSide) => side === 'pane' || side === 'full'
