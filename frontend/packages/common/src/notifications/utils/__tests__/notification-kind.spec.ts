import { describe, expect, it } from 'vitest'
import { Bell, CalendarClock, CreditCard, Users } from 'lucide-react'
import { notificationKind } from '../notification-kind'

describe('notificationKind', () => {
  it('should draw a notification by what it is about, and how much it asks', () => {
    expect(notificationKind('meeting_starting_now')).toEqual({ icon: CalendarClock, color: 'success' })
    expect(notificationKind('meeting_missed')).toEqual({ icon: CalendarClock, color: 'warning' })
    expect(notificationKind('payment_failed')).toEqual({ icon: CreditCard, color: 'danger' })
    expect(notificationKind('academy_enrollment_invited').icon).toBe(Users)
  })

  it('should fall back to a quiet bell for anything else', () => {
    expect(notificationKind('something_new')).toEqual({ icon: Bell })
  })
})
