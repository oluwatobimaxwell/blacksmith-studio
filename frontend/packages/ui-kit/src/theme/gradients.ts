/**
 * Reusable gradient strings. Chakra v2 has no first-class `gradients`
 * foundation, so these live as exported CSS strings consumed via
 * `backgroundImage={gradients.x}` or `sx={{ background: gradients.x }}`.
 *
 * Keeping these centralized means a future re-skin only touches this
 * file — not the dozen call-sites that render section backdrops, card
 * glows, and pulse keyframes.
 */

const ink = (alpha: number) => `rgba(0, 0, 0, ${alpha})`
const surface = (alpha: number) => `rgba(255, 255, 255, ${alpha})`

export const gradients = {
  /**
   * Full-viewport ambient backdrop — two stacked radial washes anchored
   * top-right and bottom-left. `intensity` (0–1+) multiplies both
   * alphas; 1 is the stock value.
   */
  ambient: (intensity = 1) =>
    `radial-gradient(ellipse 1400px 900px at 70% -20%, ${ink(0.18 * intensity)}, transparent 55%), ` +
    `radial-gradient(ellipse 1000px 700px at 10% 100%, ${ink(0.1 * intensity)}, transparent 55%)`,

  /**
   * Nav-rail interior backdrop — meant to sit over a dark
   * `surface.rail` surface, so it tints with light rather than ink.
   */
  railBackdrop:
    `radial-gradient(ellipse 600px 400px at 0% 0%, ${surface(0.04)}, transparent 50%), ` +
    `radial-gradient(ellipse 400px 300px at 100% 100%, ${surface(0.02)}, transparent 50%)`,

  /**
   * Card-corner halo for cards rendered on a dark `surface.deep` —
   * top-right (strong) and bottom-left (subtle). Used in `Callout`.
   */
  cardGlowDarkStrong: `radial-gradient(circle, ${surface(0.06)}, transparent 65%)`,
  cardGlowDarkSubtle: `radial-gradient(circle, ${surface(0.03)}, transparent 65%)`,

  /**
   * Card-corner halos for cards rendered on a light `surface.paper` —
   * used by the project-overview doc-callout and pull-quote.
   */
  cardGlowLightSubtle: `radial-gradient(circle, ${ink(0.06)}, transparent 70%)`,
  cardGlowLightFaint: `radial-gradient(circle, ${ink(0.04)}, transparent 65%)`,
}

/**
 * Helpers for animated rings (keyframe `box-shadow` values).
 * Use in `@emotion/react` `keyframes` template literals.
 *
 * The halo is drawn in ink, so it reads on any surface that follows
 * the colour mode — and on none that does not. The `OnDark` variants
 * are the same in white, for the surfaces that are dark in both modes:
 * the outer rail, an overlay, a card that left the app. A black ring
 * expanding over a near-black rail is an animation nobody sees.
 */
export const ringPulse = {
  start: `0 0 0 0 ${ink(0.35)}`,
  spread: `0 0 0 6px ${ink(0)}`,
  end: `0 0 0 0 ${ink(0)}`,
  // Slightly stronger variant for board-level / sprint-status pulses.
  startStrong: `0 0 0 0 ${ink(0.3)}`,
  spreadStrong: `0 0 0 4px ${ink(0)}`,
}

/** Fill for a halo animated with `transform`/`opacity` rather than a
 *  growing `box-shadow` — see `LiveDot`. A flat colour, because the
 *  fade is the animation's job and not the paint's. */
export const ringHalo = ink(0.35)
export const ringHaloOnDark = surface(0.45)
