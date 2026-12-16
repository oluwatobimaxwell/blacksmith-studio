import { useQueryClient } from '@tanstack/react-query'
import {
  billingAcademyBudgetsCreate,
  billingAcademyBudgetsDelete,
  billingAcademyBudgetsListOptions,
  billingAcademyBudgetsListQueryKey,
  billingAcademyBudgetsUpdate,
  useApiMutation,
  useApiQuery,
  type CreditBudget,
  type CreditBudgetRequest,
} from '@blacksmith/api'

/** All credit budgets for an org (member, project, and org-wide caps),
 * each carrying its current-period `spent`. */
export function useCreditBudgets(orgId: string | undefined) {
  return useApiQuery({
    ...billingAcademyBudgetsListOptions({ path: { org_id: orgId ?? '' } }),
    enabled: Boolean(orgId),
  })
}

function useInvalidateBudgets(orgId: string | undefined) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({
      queryKey: billingAcademyBudgetsListQueryKey({
        path: { org_id: orgId ?? '' },
      }),
    })
}

export function useCreateCreditBudget(orgId: string | undefined) {
  const invalidate = useInvalidateBudgets(orgId)
  return useApiMutation<CreditBudget, CreditBudgetRequest>({
    mutationFn: async (body) => {
      const { data } = await billingAcademyBudgetsCreate({
        path: { org_id: orgId ?? '' },
        body,
        throwOnError: true,
      })
      return data as CreditBudget
    },
    onSuccess: invalidate,
  })
}

export function useUpdateCreditBudget(orgId: string | undefined) {
  const invalidate = useInvalidateBudgets(orgId)
  return useApiMutation<CreditBudget, { budgetId: string; body: Partial<CreditBudgetRequest> }>({
    mutationFn: async ({ budgetId, body }) => {
      const { data } = await billingAcademyBudgetsUpdate({
        path: { org_id: orgId ?? '', budget_id: budgetId },
        body,
        throwOnError: true,
      })
      return data as CreditBudget
    },
    onSuccess: invalidate,
  })
}

export function useDeleteCreditBudget(orgId: string | undefined) {
  const invalidate = useInvalidateBudgets(orgId)
  return useApiMutation<void, string>({
    mutationFn: async (budgetId) => {
      await billingAcademyBudgetsDelete({
        path: { org_id: orgId ?? '', budget_id: budgetId },
        throwOnError: true,
      })
    },
    onSuccess: invalidate,
  })
}
