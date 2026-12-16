import { billingAcademyCreditsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * `CreditsSummary` for an organisation — daily / monthly included
 * counters + purchased wallet balance. Callers pass their personal
 * org id for personal billing; team-org managers pass the team org id.
 */
export function useCredits(orgId: string | undefined) {
  return useApiQuery({
    ...billingAcademyCreditsRetrieveOptions({
      path: { org_id: orgId ?? '' },
    }),
    enabled: Boolean(orgId),
  })
}
