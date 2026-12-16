import type { PricingPlan } from '@blacksmith/api'
import { isFreePlan } from '../../billing/utils/is-free-plan'

/** The kinds with a plan that costs nothing: a new workspace of one starts on it when it has no trial. */
export function freePlanKinds(plans: PricingPlan[]): Set<string> {
  return new Set(plans.filter(isFreePlan).map((plan) => plan.workspace_kind))
}
