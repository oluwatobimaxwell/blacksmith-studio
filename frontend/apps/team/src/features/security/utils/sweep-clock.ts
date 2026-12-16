/** Where the sweep is, in seconds into a turn of `seconds`, by the wall clock: one clock for the sweep and every blip,
 *  so something drawn later still lines up with it. */
function phaseAt(now: number, seconds: number): number {
  return (now / 1000) % seconds
}

/** The angle the sweep is at, clockwise from the top. */
export function sweepAngle(now: number, seconds: number): number {
  return (phaseAt(now, seconds) / seconds) * 360
}

/** The animation delays that keep the sweep and a blip at `angle` in step, as at `now`: the sweep's own turn, and the
 *  moment in every turn the sweep reaches the blip, for its ping. */
export function sweepDelays(angle: number, now: number, seconds: number): { turn: string; ping: string } {
  const phase = phaseAt(now, seconds)
  return { turn: `${-phase}s`, ping: `${(angle / 360) * seconds - phase}s` }
}
