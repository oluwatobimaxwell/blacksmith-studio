/** How something stands, in the colour it is lit with. */
export type StandingTone = 'success' | 'warning' | 'danger'

/** The faint light an overview's hero is lit with, in the colour of how it stands, from its top-left corner. */
export const HEALTH_GLOW: Record<StandingTone, string> = {
  success: 'radial(circle at 0% 0%, success.soft, transparent 55%)',
  warning: 'radial(circle at 0% 0%, warning.soft, transparent 55%)',
  danger: 'radial(circle at 0% 0%, danger.soft, transparent 55%)',
}
