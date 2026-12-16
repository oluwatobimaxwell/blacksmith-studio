import { describe, expect, it } from 'vitest'
import type { Subscription } from '@blacksmith/api'
import { deriveTeamAlerts, type AlertSpend } from '../derive-team-alerts'

const caps = {
  canManageBilling: true,
  canManageMembers: false,
  canManageTeamProjects: false,
}

const spend = (mode: 'plan' | 'credit', over: Partial<AlertSpend> = {}): AlertSpend =>
  ({
    mode,
    windowCredits: 0,
    balance: 0,
    threshold: 0,
    isLowBalance: false,
    isLoading: false,
    ...over,
  }) as AlertSpend

const build = (mode: 'plan' | 'credit', sub: Partial<Subscription>, over?: Partial<AlertSpend>) =>
  deriveTeamAlerts({
    caps,
    spend: spend(mode, over),
    subscription: sub as Subscription,
    budgets: [],
  })

const ids = (mode: 'plan' | 'credit', sub: Partial<Subscription>, over?: Partial<AlertSpend>) =>
  build(mode, sub, over).map((a) => a.id)

describe('deriveTeamAlerts — billing-mode gating', () => {
  it('should say a workspace whose trial ended is paused, whatever it pays with', () => {
    expect(ids('plan', { status: 'expired', expired: true })).toEqual(['expired'])
    expect(ids('credit', { status: 'expired', expired: true })).toEqual(['expired'])
  })

  it('should surface the trial alert in plan mode', () => {
    expect(ids('plan', { status: 'trialing' })).toContain('trial')
  })

  it('should not surface the trial alert in credit mode', () => {
    expect(ids('credit', { status: 'trialing' })).not.toContain('trial')
  })

  it('should not surface past-due or cancellation alerts in credit mode', () => {
    expect(ids('credit', { status: 'past_due' })).not.toContain('past-due')
    expect(ids('credit', { cancel_at_period_end: true })).not.toContain('canceling')
  })

  it('should still surface the low-balance alert in credit mode', () => {
    const result = ids('credit', {}, { isLowBalance: true, balance: 100, threshold: 500 })
    expect(result).toContain('low-balance')
  })
})
