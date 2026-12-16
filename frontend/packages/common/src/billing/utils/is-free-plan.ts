import type { PlanDefinition } from '@blacksmith/api'

/** Whether a plan costs nothing: a workspace starts on it and comes back to it when a paid plan ends, never buys it. */
export function isFreePlan(plan: Pick<PlanDefinition, 'price_usd_cents'>): boolean {
  return plan.price_usd_cents <= 0
}
