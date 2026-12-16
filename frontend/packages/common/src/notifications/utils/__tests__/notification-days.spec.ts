import { describe, expect, it } from 'vitest'
import type { NotificationReceipt } from '@blacksmith/api'
import { notificationDays } from '../notification-days'

const now = new Date('2026-12-02T15:00:00')
const at = (id: string, iso: string) => ({ id, created_at: iso }) as NotificationReceipt

describe('notificationDays', () => {
  it('should put each notification under today, yesterday, this week or earlier, keeping their order', () => {
    const days = notificationDays(
      [
        at('a', '2026-12-02T09:00:00'),
        at('b', '2026-12-02T08:00:00'),
        at('c', '2026-12-01T20:00:00'),
        at('d', '2026-11-28T10:00:00'),
        at('e', '2026-11-20T10:00:00'),
      ],
      now,
    )

    expect(days.map((day) => [day.label, day.receipts.map((receipt) => receipt.id)])).toEqual([
      ['Today', ['a', 'b']],
      ['Yesterday', ['c']],
      ['This week', ['d']],
      ['Earlier', ['e']],
    ])
  })
})
