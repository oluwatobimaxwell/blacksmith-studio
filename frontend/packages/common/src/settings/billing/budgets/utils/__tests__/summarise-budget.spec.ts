/**
 * The two usage numbers a budget carries.
 *
 * An `all_*` budget caps each entity, not their sum, so the meter
 * cannot be drawn against the workspace total — three members at 85
 * against a 200-per-member cap sum to 255 with nobody near the line.
 */
import { describe, expect, it } from 'vitest'
import type { CreditBudget } from '@blacksmith/api'
import { summariseBudget } from '../summarise-budget'

function budget(over: Partial<CreditBudget> = {}): CreditBudget {
  return {
    id: 'b1',
    scope: 'workspace',
    member_email: null,
    project_name: null,
    period_kind: 'month',
    limit: 200,
    is_active: true,
    spent: 50,
    peak_spent: 50,
    created_at: '2026-09-01T00:00:00Z',
    ...over,
  } as CreditBudget
}

describe('summariseBudget', () => {
  it('should draw a single-entity budget against what it spent', () => {
    const summary = summariseBudget(budget({ spent: 150, peak_spent: 150 }))

    expect(summary.usage).toBe('150 / 200 credits')
    expect(summary.ratio).toBe(0.75)
    expect(summary.closest).toBeNull()
    expect(summary.isOver).toBe(false)
  })

  it('should draw a per-member budget against its closest member', () => {
    const summary = summariseBudget(budget({ scope: 'all_members', spent: 255, peak_spent: 85 }))

    expect(summary.usage).toBe('200 per member · 255 used in total')
    expect(summary.closest).toBe('Closest member: 85 of 200')
    expect(summary.ratio).toBeCloseTo(0.425)
    expect(summary.isOver).toBe(false)
  })

  it('should keep a meter that has overrun from reading past full', () => {
    const summary = summariseBudget(budget({ spent: 260, peak_spent: 260 }))

    expect(summary.ratio).toBe(1)
    expect(summary.isOver).toBe(true)
  })

  it('should not divide by a budget of nothing', () => {
    expect(summariseBudget(budget({ limit: 0, peak_spent: 0 })).ratio).toBe(0)
  })

  it('should name whoever the budget is for', () => {
    expect(summariseBudget(budget({ scope: 'member', member_email: 'dev@x.io' })).scope).toBe('dev@x.io')
    expect(summariseBudget(budget({ scope: 'all_projects' })).scope).toBe('All projects')
  })
})
