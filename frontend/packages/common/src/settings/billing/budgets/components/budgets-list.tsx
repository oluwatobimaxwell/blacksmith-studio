import { Wallet } from 'lucide-react'
import { Button, EmptyState, RecordList } from '@blacksmith/ui-kit'
import type { CreditBudget } from '@blacksmith/api'
import { BudgetRow } from './budget-row'

interface Props {
  budgets: CreditBudget[]
  orgId: string | undefined
  isLoading: boolean
  onNew: () => void
  onEdit: (budget: CreditBudget) => void
}

const PAGE_SIZE = 10

/** Every cap on the workspace, newest first. */
export function BudgetsList({ budgets, orgId, isLoading, onNew, onEdit }: Props) {
  return (
    <RecordList
      items={budgets}
      isLoading={isLoading}
      pageSize={PAGE_SIZE}
      getItemKey={(budget) => budget.id}
      renderItem={(budget) => <BudgetRow budget={budget} orgId={orgId} onEdit={() => onEdit(budget)} />}
      emptyState={
        <EmptyState
          icon={<Wallet size={24} strokeWidth={1.5} />}
          title="No budgets yet"
          description="Add a budget to cap spend for a member, a project, or the whole workspace."
          action={
            <Button variant="primary" size="sm" onClick={onNew}>
              New budget
            </Button>
          }
        />
      }
    />
  )
}
