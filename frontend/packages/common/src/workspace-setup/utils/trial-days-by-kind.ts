import type { PricingPlan } from '@blacksmith/api'

/** How long each kind of workspace trials, read off its plans: the
 *  trial is the kind's, so every plan of a kind carries the same one. */
export function trialDaysByKind(plans: PricingPlan[]): Record<string, number> {
  return Object.fromEntries(plans.map((plan) => [plan.workspace_kind, plan.trial_days]))
}
