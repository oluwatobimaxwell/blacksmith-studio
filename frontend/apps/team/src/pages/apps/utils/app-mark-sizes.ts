/** How big an app's mark is: beside a tool or skill, in a list row, or at the top of its page. */
export type AppMarkSize = 'sm' | 'md' | 'lg'

/** Its tile's size and corners, and the room around a logo inside the tile's frame. */
export const APP_MARK_SIZES: Record<AppMarkSize, { box: string; radius: string; pad: string }> = {
  sm: { box: '28px', radius: 'sm', pad: '3px' },
  md: { box: '36px', radius: 'md', pad: '4px' },
  lg: { box: '56px', radius: 'lg', pad: '6px' },
}
