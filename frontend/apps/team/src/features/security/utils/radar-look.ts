import { tokenAt, tokenVar } from '@blacksmith/ui-kit/theme'

/** The radar's face: a faint green glow from the centre over the raised surface. */
export const RADAR_FACE = `radial-gradient(circle, ${tokenAt('success', 8)} 0%, transparent 72%), ${tokenVar('surface.raised')}`

/** The radar's rim, darkening toward the edge in either colour mode. */
export const RADAR_RIM = `inset 0 0 90px ${tokenAt('surface.canvas', 75)}`

/** The sweep's fading trail behind its leading edge. */
export const SWEEP_TRAIL = `conic-gradient(from 0deg, transparent 0deg, transparent 290deg, ${tokenAt('success', 6)} 325deg, ${tokenAt('success', 30)} 360deg)`

/** The sweep's leading edge, bright at the centre and fading out. */
export const SWEEP_EDGE = `linear-gradient(to top, ${tokenVar('success')}, transparent)`

/** A soft glow round something drawn in `color`. */
export function glowOf(color: string, size = 12): string {
  return `0 0 ${size}px 1px ${tokenAt(color, 60)}`
}
