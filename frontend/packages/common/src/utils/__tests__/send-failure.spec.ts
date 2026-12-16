import { describe, expect, it } from 'vitest'
import { describeQuotaFailure, describeSendFailure } from '../send-failure'

const HREFS = {
  edit_budget: '/ws-1/org/settings/billing/budgets',
  top_up: '/ws-1/org/settings/billing',
  upgrade_plan: '/ws-1/org/settings/billing/plans',
}

function quotaError(resolution: Record<string, unknown>, detail = 'Out.') {
  // Shaped like the wrapper `useApiMutation` hands to onError: a plain
  // Error whose `cause` is the raw response body.
  const error = new Error('flattened') as Error & { cause: unknown }
  error.cause = {
    error: { code: 'quota_exceeded', detail, resolution },
  }
  return error
}

describe('describeSendFailure', () => {
  it('should offer the budget when the reader may raise it', () => {
    const failure = describeSendFailure(quotaError({ action: 'edit_budget', allowed: true, reason: '' }), HREFS)

    expect(failure.action).toEqual({
      label: 'Edit budget',
      href: HREFS.edit_budget,
    })
  })

  it('should name who to ask instead of a control that would 403', () => {
    const failure = describeSendFailure(
      quotaError({
        action: 'edit_budget',
        allowed: false,
        reason: 'Ask an owner, admin, or billing manager to raise it.',
      }),
      HREFS,
    )

    expect(failure.action).toBeUndefined()
    expect(failure.reason).toContain('billing manager')
  })

  it('should point at the wallet for a top-up', () => {
    const failure = describeSendFailure(quotaError({ action: 'top_up', allowed: true, reason: '' }), HREFS)

    expect(failure.action?.label).toBe('Add credits')
    expect(failure.action?.href).toBe(HREFS.top_up)
  })

  it('should carry the server sentence through as the reason', () => {
    const failure = describeSendFailure(
      quotaError(
        { action: 'edit_budget', allowed: true, reason: '' },
        'This project has used all 100 credits in its budget for this period.',
      ),
      HREFS,
    )

    expect(failure.reason).toBe('This project has used all 100 credits in its budget for this period.')
  })

  it('should offer nothing when there is nowhere to send the reader', () => {
    const failure = describeSendFailure(quotaError({ action: 'none', allowed: true, reason: '' }), HREFS)

    expect(failure.action).toBeUndefined()
  })

  it('should offer nothing when the workspace has no route yet', () => {
    const failure = describeSendFailure(quotaError({ action: 'edit_budget', allowed: true, reason: '' }), {})

    expect(failure.action).toBeUndefined()
    expect(failure.reason).toBe('Out.')
  })

  it('should fall back to the plain message for an ordinary failure', () => {
    const failure = describeSendFailure(new Error('Network hiccup.'), HREFS)

    expect(failure.reason).toBe('Network hiccup.')
    expect(failure.action).toBeUndefined()
  })
})

function refusal(code: string, detail: string) {
  const error = new Error('flattened') as Error & { cause: unknown }
  error.cause = { error: { code, detail } }
  return error
}

describe('describeSendFailure for a plan refusal', () => {
  it('should send an ended trial to the plans, as a refusal', () => {
    const failure = describeSendFailure(refusal('trial_ended', 'Your trial has ended.'), HREFS)

    expect(failure).toEqual({
      reason: 'Your trial has ended.',
      isPlanRefusal: true,
      action: { label: 'See plans', href: HREFS.upgrade_plan },
    })
  })

  it('should send an overdue payment to billing', () => {
    const failure = describeSendFailure(refusal('past_due', 'Your payment is overdue.'), HREFS)

    expect(failure.action).toEqual({ label: 'Update payment', href: HREFS.top_up })
  })

  it('should still be a refusal with nowhere to send the reader', () => {
    const failure = describeSendFailure(refusal('trial_ended', 'Your trial has ended.'), {})

    expect(failure).toEqual({ reason: 'Your trial has ended.', isPlanRefusal: true })
  })
})

describe('describeQuotaFailure', () => {
  it('should offer the same way out for a refusal kept on a record', () => {
    const failure = describeQuotaFailure(
      { detail: 'Out.', resolution: { action: 'top_up', allowed: true, reason: '' } },
      HREFS,
    )

    expect(failure).toEqual({ reason: 'Out.', action: { label: 'Add credits', href: HREFS.top_up } })
  })
})
