import { intervalToDuration } from 'date-fns'

const two = (value: number | undefined) => String(value ?? 0).padStart(2, '0')

/**
 * Elapsed-time ticker, for a duration that is still running: the clock
 * beside a live call or a run.
 *
 *   formatElapsed(45)     → "00:45"
 *   formatElapsed(750)    → "12:30"
 *   formatElapsed(24630)  → "6:50:30"
 *   formatElapsed(93784)  → "1d 2:03:04"
 *
 * Minutes and seconds keep two digits, so the ticker holds its width from
 * one second to the next. Distinct from `formatDuration`, which reads a
 * finished duration as prose ("12 min 30s").
 */
export function formatElapsed(seconds: number): string {
  const { days, hours, minutes, seconds: secs } = intervalToDuration({ start: 0, end: Math.max(0, seconds) * 1000 })
  const clock = `${two(minutes)}:${two(secs)}`
  if (!days && !hours) return clock
  const withHours = `${hours ?? 0}:${clock}`
  return days ? `${days}d ${withHours}` : withHours
}
