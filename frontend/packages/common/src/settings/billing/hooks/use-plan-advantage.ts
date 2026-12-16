import { useMemo } from 'react'
import type { PlanDefinition, Subscription } from '@blacksmith/api'
import { usePlans, useSubscription } from '@blacksmith/common/queries/billing'
import { planAdvantage } from '../utils/plan-advantage'

/** What a plan would carry beside the credits being bought. The
 *  catalogue is fetched only once the modal is open: the surface
 *  underneath may never have asked for it, and nobody who does not
 *  open this is owed the request. */
export function usePlanAdvantage(credits: number, isOpen: boolean, orgId: string | undefined) {
  const plans = usePlans(isOpen && Boolean(orgId))
  const subscription = useSubscription(orgId)

  return useMemo(
    () =>
      planAdvantage({
        credits,
        plans: plans.data as PlanDefinition[] | undefined,
        subscription: subscription.data as Subscription | undefined,
      }),
    [credits, plans.data, subscription.data],
  )
}
