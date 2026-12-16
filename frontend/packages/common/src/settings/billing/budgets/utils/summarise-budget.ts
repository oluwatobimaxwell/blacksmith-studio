import type { CreditBudget } from '@blacksmith/api'

export interface BudgetSummary {
  /** Who or what the budget caps. */
  scope: string
  period: 'Daily' | 'Monthly'
  /** The usage line under the title. */
  usage: string
  /** The line under the meter, when the meter is not measuring the
   *  number on the usage line. */
  closest: string | null
  /** How full the meter is, 0 to 1. */
  ratio: number
  isOver: boolean
}

/**
 * Everything a budget row reads, in one place.
 *
 * `all_*` budgets apply `limit` to each entity rather than to their
 * sum, so `spent` — the workspace total — cannot be drawn against it:
 * on a 200-per-member cap, three members at 85 sum to 255 and nobody
 * is close to being cut off. The meter reads `peak_spent`, the most
 * any one entity spent, which is the number that answers "is anyone
 * about to be blocked?". For single-entity budgets the two are the
 * same, so this is one rule rather than two branches.
 */
export function summariseBudget(budget: CreditBudget): BudgetSummary {
  const perEntity = budget.scope === 'all_members' || budget.scope === 'all_projects'
  const unit = budget.scope === 'all_members' ? 'member' : 'project'
  const limit = budget.limit.toLocaleString()

  return {
    scope: scopeLabel(budget),
    period: budget.period_kind === 'day' ? 'Daily' : 'Monthly',
    usage: perEntity
      ? `${limit} per ${unit} · ${budget.spent.toLocaleString()} used in total`
      : `${budget.spent.toLocaleString()} / ${limit} credits`,
    closest: perEntity ? `Closest ${unit}: ${budget.peak_spent.toLocaleString()} of ${limit}` : null,
    ratio: budget.limit > 0 ? Math.min(budget.peak_spent / budget.limit, 1) : 0,
    isOver: budget.peak_spent >= budget.limit,
  }
}

function scopeLabel(budget: CreditBudget): string {
  switch (budget.scope) {
    case 'all_members':
      return 'All members'
    case 'member':
      return budget.member_email || 'Member'
    case 'all_projects':
      return 'All projects'
    case 'project':
      return budget.project_name || 'Project'
    default:
      return 'Whole workspace'
  }
}
