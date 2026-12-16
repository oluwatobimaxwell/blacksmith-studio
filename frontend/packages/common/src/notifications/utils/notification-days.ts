import type { NotificationReceipt } from '@blacksmith/api'

export interface NotificationDay {
  label: string
  receipts: NotificationReceipt[]
}

const DAY_MS = 24 * 60 * 60 * 1000

/** When a notification came, as the list heads it: today, yesterday, in the last week, or before. */
function dayLabel(createdAt: string, now: Date): string {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const at = Date.parse(createdAt)
  if (at >= startOfToday) return 'Today'
  if (at >= startOfToday - DAY_MS) return 'Yesterday'
  if (at >= startOfToday - 6 * DAY_MS) return 'This week'
  return 'Earlier'
}

/** Notifications, newest first, under the day each came: consecutive ones of a day together. */
export function notificationDays(receipts: readonly NotificationReceipt[], now: Date = new Date()): NotificationDay[] {
  const days: NotificationDay[] = []
  for (const receipt of receipts) {
    const label = dayLabel(receipt.created_at, now)
    const last = days[days.length - 1]
    if (last?.label === label) last.receipts.push(receipt)
    else days.push({ label, receipts: [receipt] })
  }
  return days
}
