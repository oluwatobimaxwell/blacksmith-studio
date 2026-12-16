import pluralize from 'pluralize'
/** "Just now" / "5 minutes ago" / "Mar 14" — same shape as the
 *  conversation list's relative-time formatter. Used as a small
 *  metadata caption on the docs detail. */
export function formatRelativeTime(iso: string | null): string {
  if (!iso) return ''
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return ''
  const now = new Date()
  const delta = (now.getTime() - then.getTime()) / 1000

  if (delta < 60) return 'just now'
  if (delta < 3600) {
    const mins = Math.floor(delta / 60)
    return `${pluralize('minute', mins, true)} ago`
  }
  if (delta < 86400) {
    const hours = Math.floor(delta / 3600)
    return `${pluralize('hour', hours, true)} ago`
  }
  if (delta < 604800) {
    const days = Math.floor(delta / 86400)
    return days === 1 ? 'yesterday' : `${days} days ago`
  }
  const sameYear = now.getFullYear() === then.getFullYear()
  return then.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}
