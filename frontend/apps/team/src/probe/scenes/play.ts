/** One moment of a scene: how long after the one before it comes, and what happens then. */
export type Beat = [afterMs: number, act: () => void]

/** Plays a scene's moments in order, each its own wait after the one before. */
export function play(beats: readonly Beat[]) {
  let at = 0
  for (const [after, act] of beats) {
    at += after
    window.setTimeout(act, at)
  }
}
