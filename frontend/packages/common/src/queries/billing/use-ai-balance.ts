import { billingAcademyAiBalanceRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** What is left on a self-hosted instance's own AI accounts, for a workspace's billing page. Asked of the provider
 *  each time the page opens, so it is never cached for long. */
export function useAiBalance(orgId: string | undefined) {
  return useApiQuery({
    ...billingAcademyAiBalanceRetrieveOptions({ path: { org_id: orgId ?? '' } }),
    enabled: Boolean(orgId),
    staleTime: 60_000,
  })
}
