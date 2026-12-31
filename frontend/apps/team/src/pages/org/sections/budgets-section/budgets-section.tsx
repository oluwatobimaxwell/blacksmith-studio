import { Plus } from 'lucide-react'
import type { CreditBudget } from '@blacksmith/api'
import { Button, SettingsSectionPage } from '@blacksmith/ui-kit'
import { BudgetFormModal, BudgetsList, useBillingConfig, useBudgetsSection } from '@blacksmith/common/settings/billing'
import { useCreditBudgets } from '@blacksmith/common/queries/billing'
import { BUDGETS_DESCRIPTION } from '../billing-section/utils/copy'

/** The workspace's spending caps in its settings: each budget, and making or changing one. */
export default function BudgetsSection() {
  const { orgId } = useBillingConfig()
  const budgets = useCreditBudgets(orgId)
  const section = useBudgetsSection()

  return (
    <SettingsSectionPage
      title="Budgets"
      description={BUDGETS_DESCRIPTION}
      isLoading={budgets.isLoading}
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus size={14} aria-hidden />} onClick={section.openNew}>
          New budget
        </Button>
      }
    >
      <BudgetsList
        budgets={(budgets.data ?? []) as CreditBudget[]}
        orgId={orgId}
        isLoading={budgets.isLoading}
        onNew={section.openNew}
        onEdit={section.openEdit}
      />
      <BudgetFormModal
        isOpen={section.form.isOpen}
        onClose={section.form.onClose}
        orgId={orgId}
        editing={section.editing}
      />
    </SettingsSectionPage>
  )
}
