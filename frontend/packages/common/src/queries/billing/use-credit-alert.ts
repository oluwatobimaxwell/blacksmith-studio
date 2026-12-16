import { useQueryClient } from '@tanstack/react-query'
import {
  billingAcademyCreditAlertUpdate,
  billingAcademyCreditsRetrieveQueryKey,
  useApiMutation,
  type CreditsSummary,
} from '@blacksmith/api'

/**
 * Sets an org's low-balance alert threshold (credits). 0 disables the
 * alert. Invalidates the credits query so the balance strip + banner
 * pick up the new threshold immediately.
 */
export function useUpdateCreditAlertThreshold(orgId: string | undefined) {
  const queryClient = useQueryClient()
  return useApiMutation<CreditsSummary, { low_balance_threshold: number }>({
    mutationFn: async (body) => {
      const { data } = await billingAcademyCreditAlertUpdate({
        path: { org_id: orgId ?? '' },
        body,
        throwOnError: true,
      })
      return data as CreditsSummary
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: billingAcademyCreditsRetrieveQueryKey({
          path: { org_id: orgId ?? '' },
        }),
      })
    },
  })
}
