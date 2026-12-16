import { billingAcademyUsageListOptions, useApiQuery } from '@blacksmith/api'

/**
 * Plan-quota usage counters (projects, sprints, AI credits, etc.)
 * for an organisation. Callers pass their personal org id for
 * personal billing; team-org managers pass the team org id.
 */
export function useUsage(orgId: string | undefined) {
  return useApiQuery({
    ...billingAcademyUsageListOptions({
      path: { org_id: orgId ?? '' },
    }),
    enabled: Boolean(orgId),
  })
}
