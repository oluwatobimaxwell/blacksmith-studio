import { describe, expect, it } from 'vitest'
import { toAttentionItems } from '../to-attention-items'

describe('toAttentionItems', () => {
  it('should leave the credit alerts off a dashboard and link the rest', () => {
    const alerts = [
      { id: 'low-balance', tone: 'warning' as const, message: 'Low', actionLabel: 'Top up', target: 'billing' },
      { id: 'budget', tone: 'danger' as const, message: 'Budget', actionLabel: 'Adjust', target: 'budgets' },
      {
        id: 'pending',
        tone: 'warning' as const,
        message: '2 people are pending invitation.',
        actionLabel: 'Review',
        target: 'members',
      },
    ]

    const items = toAttentionItems(alerts, (alert) => `/${alert.target}`)

    expect(items).toEqual([
      {
        id: 'pending',
        tone: 'warning',
        topic: 'Pending invites',
        message: '2 people are pending invitation.',
        actionLabel: 'Review',
        href: '/members',
      },
    ])
  })
})
