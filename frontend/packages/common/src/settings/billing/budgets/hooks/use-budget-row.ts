import { useDisclosure, useToast, type UseDisclosureReturn } from '@blacksmith/ui-kit'
import { getErrorMessage } from '@blacksmith/api'
import { useDeleteCreditBudget } from '@blacksmith/common/queries/billing'

export interface BudgetRowActions {
  confirm: UseDisclosureReturn
  onDelete: () => void
  isDeleting: boolean
}

/** Removing one budget: the confirmation, the call, and what to say
 *  when it fails. */
export function useBudgetRow(orgId: string | undefined, budgetId: string): BudgetRowActions {
  const remove = useDeleteCreditBudget(orgId)
  const confirm = useDisclosure()
  const toast = useToast()

  const onDelete = () =>
    remove.mutate(budgetId, {
      onSuccess: () => confirm.onClose(),
      onError: (error) =>
        toast({
          title: "Couldn't remove the budget",
          description: getErrorMessage(error),
          intent: 'danger',
        }),
    })

  return { confirm, onDelete, isDeleting: remove.isPending }
}
