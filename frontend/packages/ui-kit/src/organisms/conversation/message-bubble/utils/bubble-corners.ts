/** Where a bubble sits in its sender's run. */
export interface BubbleRun {
  continues?: boolean
  continued?: boolean
}

const TUCKED = '4px'

/** Tucks the corners on the avatar side where a run's bubbles meet, so
 *  one sender's messages read as one stack. */
export function bubbleCorners({ continues, continued }: BubbleRun) {
  return {
    ...(continues ? { borderTopLeftRadius: TUCKED } : {}),
    ...(continued ? { borderBottomLeftRadius: TUCKED } : {}),
  }
}
