import { keepPreviousData } from '@tanstack/react-query'
import { billingAcademyCreditPurchasesListOptions, useApiQuery } from '@blacksmith/api'
import type { PageParams } from '../pagination'

/**
 * `CreditPurchase` history for an organisation — one row per
 * credit-pack checkout that landed, newest first. Callers pass their
 * personal org id for personal billing; team-org managers pass the
 * team org id.
 *
 * Paginated, so a surface that only needs to say how many there are
 * asks for one row and reads `count` off the page.
 */
export function useCreditPurchases(
  orgId: string | undefined,
  { page = 1, pageSize = 20, enabled = true }: PageParams = {},
) {
  return useApiQuery({
    ...billingAcademyCreditPurchasesListOptions({
      path: { org_id: orgId ?? '' },
      query: { page, page_size: pageSize },
    }),
    enabled: Boolean(orgId) && enabled,
    // Paging should not blank the list it is paging.
    placeholderData: keepPreviousData,
  })
}
