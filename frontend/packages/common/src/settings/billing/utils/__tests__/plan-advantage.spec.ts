import { describe, expect, it } from 'vitest'
import type { PlanDefinition, Subscription } from '@blacksmith/api'
import { planAdvantage } from '../plan-advantage'

function plan(over: Partial<PlanDefinition>): PlanDefinition {
  return {
    slug: 'lite',
    name: 'Lite',
    workspace_kind: 'personal',
    price_usd_cents: 800,
    annual_price_usd_cents: 8_000,
    monthly_credits: 2_000,
    topup_discount_percent: 0,
    topup_credit_price_usd_micros: 5_000,
    topup_min_purchase_usd_cents: 500,
    trial_days: 0,
    preview_size: null,
    max_live_previews: null,
    included_seats: null,
    extra_seat_credits: 0,
    extra_seat_price_usd_cents: 0,
    annual_extra_seat_price_usd_cents: 0,
    ...over,
  } as PlanDefinition
}

const PLANS = [
  plan({ slug: 'personal_free', name: 'Free', price_usd_cents: 0, monthly_credits: 250, max_live_previews: 1 }),
  plan({ slug: 'lite', name: 'Lite', price_usd_cents: 800, monthly_credits: 2_000, max_live_previews: 1 }),
  plan({
    slug: 'plus',
    name: 'Plus',
    price_usd_cents: 1_400,
    monthly_credits: 3_600,
    topup_discount_percent: 5,
    max_live_previews: 2,
  }),
  plan({
    slug: 'max',
    name: 'Max',
    price_usd_cents: 2_900,
    monthly_credits: 7_500,
    topup_discount_percent: 10,
    max_live_previews: 3,
  }),
  plan({ slug: 'school', name: 'School', workspace_kind: 'school', price_usd_cents: 900, monthly_credits: 9_000 }),
]

function subscription(over: Partial<Subscription> = {}): Subscription {
  return { plan_slug: 'personal_free', workspace_kind: 'personal', ...over } as Subscription
}

describe('planAdvantage', () => {
  it('should name the cheapest plan carrying more credits than the top-up', () => {
    expect(planAdvantage({ credits: 2_500, plans: PLANS, subscription: subscription() })).toEqual({
      name: 'Plus',
      priceCents: 1_400,
      monthlyCredits: 3_600,
      extraCredits: 1_100,
      livePreviews: 2,
      currentLivePreviews: 1,
      topupDiscountPercent: 5,
    })
  })

  it('should stay within the workspace kind', () => {
    const advantage = planAdvantage({ credits: 8_000, plans: PLANS, subscription: subscription() })

    expect(advantage).toBeNull()
  })

  it('should say nothing to somebody whose plan already carries more', () => {
    const onMax = subscription({ plan_slug: 'max' })

    expect(planAdvantage({ credits: 1_000, plans: PLANS, subscription: onMax })).toBeNull()
  })

  it('should skip a free plan, which is not something to go and buy', () => {
    expect(planAdvantage({ credits: 100, plans: PLANS, subscription: subscription() })?.name).toBe('Lite')
  })

  it('should say nothing before the plans and the subscription are known', () => {
    expect(planAdvantage({ credits: 2_500, plans: undefined, subscription: subscription() })).toBeNull()
    expect(planAdvantage({ credits: 2_500, plans: PLANS, subscription: undefined })).toBeNull()
  })
})
