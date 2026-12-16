import { relativeTime } from '../utils/relative-time'

/** `relativeTime` as the tail of a sentence: "just now", "3h ago",
 *  "on Sep 1". Empty when the timestamp is unreadable. */
export function syncedWhen(iso: string, now: Date = new Date()): string {
  const compact = relativeTime(iso, now)
  if (!compact) return ''
  if (compact === 'now') return 'just now'
  if (/^\d+[mhd]$/.test(compact)) return `${compact} ago`
  return `on ${compact}`
}
