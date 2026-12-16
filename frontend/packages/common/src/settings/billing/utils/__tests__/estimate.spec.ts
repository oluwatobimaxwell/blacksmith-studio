import { describe, expect, it } from 'vitest'
import type { CreditBudget } from '@blacksmith/api'
import { DEFAULT_PER_MEMBER_BUDGET, creditsToCents, perMemberMonthlyBudget } from '../estimate'

const budget = (scope: string, period_kind: string, limit: number): CreditBudget =>
  ({ scope, period_kind, limit }) as CreditBudget

describe('perMemberMonthlyBudget', () => {
  it('should return the configured all_members monthly cap when set', () => {
    const result = perMemberMonthlyBudget([budget('all_members', 'month', 8_000)])
    expect(result).toBe(8_000)
  })

  it('should ignore day-period and other-scope budgets', () => {
    const result = perMemberMonthlyBudget([budget('all_members', 'day', 200), budget('all_projects', 'month', 10_000)])
    expect(result).toBe(DEFAULT_PER_MEMBER_BUDGET)
  })

  it('should fall back to the default for undefined', () => {
    expect(perMemberMonthlyBudget(undefined)).toBe(DEFAULT_PER_MEMBER_BUDGET)
  })
})

describe('creditsToCents', () => {
  it('should round up sub-cent amounts to whole cents', () => {
    // 1,001 credits × 5,000 micros = 5,005,000 micros = 500.5 cents → 501
    expect(creditsToCents(1_001, 5_000)).toBe(501)
  })

  it('should never return below one cent', () => {
    expect(creditsToCents(0, 5_000)).toBe(1)
  })
})
