/** Today's messages read as an age ("just now", "12 min", "3h"); older
 *  ones as the clock time, since the day separator above names the day. */
export function formatMessageTime(iso: string, now = new Date()): string {
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return ''
  if (then.toDateString() !== now.toDateString()) {
    return then.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  }
  const minutes = Math.max(0, (now.getTime() - then.getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${Math.floor(minutes)} min`
  return `${Math.floor(minutes / 60)}h`
}
