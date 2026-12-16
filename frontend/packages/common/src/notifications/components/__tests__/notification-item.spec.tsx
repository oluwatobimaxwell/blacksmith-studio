import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { NotificationReceipt } from '@blacksmith/api'
import { NotificationItem } from '../notification-item'

function receipt(over: Partial<NotificationReceipt> = {}): NotificationReceipt {
  return {
    id: 'r1',
    event_kind: 'task_assigned',
    title: 'You were given a ticket',
    body: 'Wire the uploader, in Sprint 1.',
    action_url: '/w-1/projects/p-1/tasks/t-1',
    is_read: false,
    read_at: null,
    created_at: new Date().toISOString(),
    ...over,
  } as NotificationReceipt
}

describe('NotificationItem', () => {
  it('should open what it is about in one click, reading it', async () => {
    const onSetRead = vi.fn()
    const { user } = render(<NotificationItem receipt={receipt()} onSetRead={onSetRead} />)

    const row = screen.getByRole('link', { name: /you were given a ticket/i })
    expect(row).toHaveAttribute('href', '/w-1/projects/p-1/tasks/t-1')
    await user.click(row)

    expect(onSetRead).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1' }), true)
  })

  it('should open one about nothing in particular out to all it says', async () => {
    const { user } = render(<NotificationItem receipt={receipt({ action_url: '' })} onSetRead={vi.fn()} />)

    const row = screen.getByRole('button', { name: /you were given a ticket/i })
    await user.click(row)

    expect(row).toHaveAttribute('aria-expanded', 'true')
  })

  it('should be set read or unread from its edge without opening it', async () => {
    const onSetRead = vi.fn()
    const { user } = render(<NotificationItem receipt={receipt({ is_read: true })} onSetRead={onSetRead} />)

    await user.click(screen.getByRole('button', { name: 'Mark as unread' }))

    expect(onSetRead).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1' }), false)
  })
})
