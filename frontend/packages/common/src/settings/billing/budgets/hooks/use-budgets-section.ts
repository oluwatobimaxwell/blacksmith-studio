import { useState } from 'react'
import { useDisclosure, type UseDisclosureReturn } from '@blacksmith/ui-kit'
import type { CreditBudget } from '@blacksmith/api'

export interface BudgetsSectionState {
  form: UseDisclosureReturn
  /** The budget the form is editing, or null for a new one. */
  editing: CreditBudget | null
  openNew: () => void
  openEdit: (budget: CreditBudget) => void
}

/** Which budget the form is on, if it is open at all. */
export function useBudgetsSection(): BudgetsSectionState {
  const form = useDisclosure()
  const [editing, setEditing] = useState<CreditBudget | null>(null)

  return {
    form,
    editing,
    openNew: () => {
      setEditing(null)
      form.onOpen()
    },
    openEdit: (budget: CreditBudget) => {
      setEditing(budget)
      form.onOpen()
    },
  }
}
