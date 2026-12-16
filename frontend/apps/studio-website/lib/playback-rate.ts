/** The speeds a recording can be played at, in the order the speed button steps through them. */
export const PLAYBACK_RATES: [number, ...number[]] = [1, 1.25, 1.5, 2]

/** How far the skip buttons jump, in seconds. */
export const SKIP_SECONDS = 15

/** The speed after this one, back to the first after the last. */
export function nextPlaybackRate(rate: number): number {
  const at = PLAYBACK_RATES.indexOf(rate)
  return PLAYBACK_RATES[(at + 1) % PLAYBACK_RATES.length] ?? PLAYBACK_RATES[0]
}

/** A speed as the button shows it: "1.25×". */
export function formatPlaybackRate(rate: number): string {
  return `${rate}×`
}
