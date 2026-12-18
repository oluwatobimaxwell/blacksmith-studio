/** How big an app's mark is: in a compact tile, on a card, or at the top of its page. */
export type AppMarkSize = 'sm' | 'md' | 'lg'

export const APP_MARK_SIZES: Record<AppMarkSize, { box: string; radius: string }> = {
  sm: { box: '28px', radius: 'sm' },
  md: { box: '32px', radius: 'md' },
  lg: { box: '76px', radius: 'xl' },
}
