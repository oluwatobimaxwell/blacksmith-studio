import { billingAcademySubscriptionRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * `Subscription` row for an organisation — plan slug, status
 * (`active`, `past_due`, `trialing`, `canceled`),
 * `cancel_at_period_end`, `trial_end`, `current_period_end`, and
 * grandfathering anchor. Callers pass their personal org id for
 * personal billing; team-org managers pass the team org id.
 */
export function useSubscription(orgId: string | undefined) {
  return useApiQuery({
    ...billingAcademySubscriptionRetrieveOptions({
      path: { org_id: orgId ?? '' },
    }),
    enabled: Boolean(orgId),
  })
}
