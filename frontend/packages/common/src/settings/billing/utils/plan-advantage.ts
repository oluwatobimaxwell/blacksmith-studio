import type { PlanDefinition, Subscription } from '@blacksmith/api'

export interface PlanAdvantage {
  name: string
  /** The plan's monthly price, in USD cents. */
  priceCents: number
  monthlyCredits: number
  /** Credits over what this top-up buys once. */
  extraCredits: number
  /** Previews that may run at once, and how many run today. */
  livePreviews: number | null
  currentLivePreviews: number | null
  /** Taken off any credits bought on top of the plan. */
  topupDiscountPercent: number
}

interface PlanAdvantageInput {
  /** The credits this top-up buys. */
  credits: number
  plans: PlanDefinition[] | undefined
  subscription: Subscription | undefined
}

/**
 * The plan worth naming beside a top-up: the cheapest one for this
 * workspace that carries more credits every month than this purchase
 * buys once.
 *
 * Null when there is nothing honest to say — no plan carries that
 * many, or the buyer is already on one that carries more. Somebody
 * topping up on the biggest plan is not short of a plan.
 */
export function planAdvantage({ credits, plans, subscription }: PlanAdvantageInput): PlanAdvantage | null {
  if (!plans || !subscription || credits <= 0) return null
  const current = plans.find((plan) => plan.slug === subscription.plan_slug)
  const currentCredits = current?.monthly_credits ?? 0

  const best = plans
    .filter((plan) => plan.workspace_kind === subscription.workspace_kind)
    .filter((plan) => plan.price_usd_cents > 0)
    .filter((plan) => plan.monthly_credits > credits && plan.monthly_credits > currentCredits)
    .sort((a, b) => a.price_usd_cents - b.price_usd_cents)[0]

  if (!best) return null
  return {
    name: best.name,
    priceCents: best.price_usd_cents,
    monthlyCredits: best.monthly_credits,
    extraCredits: best.monthly_credits - credits,
    livePreviews: best.max_live_previews,
    currentLivePreviews: current?.max_live_previews ?? null,
    topupDiscountPercent: best.topup_discount_percent,
  }
}
