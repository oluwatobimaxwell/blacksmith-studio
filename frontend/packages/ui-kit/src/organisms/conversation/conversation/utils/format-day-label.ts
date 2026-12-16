const DAY_MS = 86_400_000

/** "Today", "Yesterday", "Monday" within the week, then "Mon 14 Oct"
 *  (with the year once it isn't this one). */
export function formatDayLabel(iso: string, now = new Date()): string {
  const day = new Date(iso)
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const daysAgo = Math.round((startOf(now) - startOf(day)) / DAY_MS)
  if (daysAgo === 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'
  if (daysAgo > 1 && daysAgo < 7) return day.toLocaleDateString(undefined, { weekday: 'long' })
  return day.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(day.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  })
}
