/** How long ago a repo was last pushed, in the picker's short form. */
export function formatRepoPushed(iso: string): string {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  const secs = Math.max(1, Math.floor((Date.now() - t) / 1000))
  if (secs < 60) return 'just now'
  const mins = Math.floor(secs / 60)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}
