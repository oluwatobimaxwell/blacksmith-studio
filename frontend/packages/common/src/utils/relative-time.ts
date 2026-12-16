/** Compact "how long ago" for an audit row — `3m`, `2h`, `4d`, then a
 *  date once a week has passed and the exact day matters more than the
 *  distance. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return ''

  const seconds = Math.round((now.getTime() - then.getTime()) / 1000)
  if (seconds < 45) return 'now'
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  if (seconds < 86_400) return `${Math.round(seconds / 3600)}h`
  if (seconds < 604_800) return `${Math.round(seconds / 86_400)}d`

  return then.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
