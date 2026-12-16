/** How often a visible tab in use says it is here. The server's mark lasts a little over two beats. */
export const BEAT_MS = 60_000

/** A visible tab nobody has touched for this long is not someone here: a screen left on is not a person. */
export const IDLE_MS = 5 * 60_000

/** What counts as using the tab. */
export const INPUT_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const

interface Args {
  isHidden: boolean
  lastInputAt: number
  now: number
}

/** Whether this tab has someone at it: visible, and used lately. */
export function isInUse({ isHidden, lastInputAt, now }: Args): boolean {
  return !isHidden && now - lastInputAt < IDLE_MS
}
