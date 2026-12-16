/**
 * Natural-language duration formatter. Anything under a minute
 * renders as seconds; whole minutes drop the trailing seconds:
 *
 *   formatDuration(0)    → "0s"
 *   formatDuration(45)   → "45s"
 *   formatDuration(60)   → "1 min"
 *   formatDuration(750)  → "12 min 30s"
 *
 * Use this for past-tense / read-only durations (a meeting that
 * lasted 12 min). For a live ticker like the call timer, prefer a
 * `MM:SS` clock formatter — that's a different concern.
 */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m === 0) return `${s}s`
  if (s === 0) return `${m} min`
  return `${m} min ${s}s`
}
