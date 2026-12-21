/** The docs grid's columns and gaps, for every section of it: as many cards across as fit at a card's least width, so
 *  two side by side on a phone, and the grid follows the room it is given rather than the window, narrow beside a
 *  side panel on a wide screen. */
export const DOC_GRID_LAYOUT = { minChildWidth: '160px', spacing: { base: 'sm', md: 'md' } } as const

/** The same on a page beside the studio's sidebar, where a card shows how its artifact starts and wants more room. */
export const PAGE_DOC_GRID_LAYOUT = { ...DOC_GRID_LAYOUT, minChildWidth: { base: '160px', md: '220px' } } as const
