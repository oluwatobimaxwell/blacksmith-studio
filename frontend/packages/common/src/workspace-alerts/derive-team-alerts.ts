import type { CreditBudget, Subscription } from '@blacksmith/api'

export type AlertTarget = 'billing' | 'members' | 'budgets' | 'projects'

export interface TeamAlert {
  id: string
  tone: 'danger' | 'warning'
  message: string
  actionLabel: string
  target: AlertTarget
}

/** What the alerts read of the workspace's spending. */
export interface AlertSpend {
  mode: 'plan' | 'credit'
  balance: number
  threshold: number
  isLowBalance: boolean
}

interface Caps {
  canManageBilling: boolean
  canManageMembers: boolean
  canManageTeamProjects: boolean
}

interface AlertInput {
  caps: Caps
  spend: AlertSpend
  subscription: Subscription | undefined
  /** Invitations nobody has accepted, from the members summary.
   *  Surfaces that name those people one at a time pass nothing and
   *  get no alert about them. */
  pendingInvites?: number
  budgets: CreditBudget[] | undefined
}

/**
 * Derives the "needs attention" strip from already-fetched dashboard
 * data — pure, so it's trivial to reason about and reorder.
 *
 * Nothing here is about projects any more. The one alert that was
 * counted projects nobody had joined, and most projects here are
 * built by one person: an organisation of solo projects opened to a
 * warning about every one of them. Every
 * alert is gated by the capability that lets the manager act on it, so
 * we never surface a nudge that leads to a page they can't open.
 * Danger sorts ahead of warning.
 */
export function deriveTeamAlerts(input: AlertInput): TeamAlert[] {
  const { caps, spend, subscription: sub, pendingInvites = 0, budgets } = input
  const alerts: TeamAlert[] = []

  if (caps.canManageBilling) {
    // Subscription-lifecycle nudges (past-due, trial, cancellation) only
    // apply in plan mode. A prepaid credit wallet has no card on file,
    // no trial, and no past-due gate — surfacing "add a payment method
    // to keep access" there is wrong. Credit mode leans on the wallet's
    // own low-balance nudge below instead.
    const isPlanMode = spend.mode === 'plan'

    // Not gated on plan mode: a workspace whose trial ended without a
    // plan is paused whatever it pays with, and the banner says so too.
    if (sub?.expired) {
      alerts.push({
        id: 'expired',
        tone: 'danger',
        message: 'Your trial has ended. Nothing new can be made and the AI team is paused until you choose a plan.',
        actionLabel: 'Choose a plan',
        target: 'billing',
      })
    }
    if (isPlanMode && (sub?.past_due || sub?.status === 'past_due')) {
      alerts.push({
        id: 'past-due',
        tone: 'danger',
        message: 'Payment is past due — your team may lose access.',
        actionLabel: 'Fix billing',
        target: 'billing',
      })
    }
    if (spend.isLowBalance) {
      alerts.push({
        id: 'low-balance',
        tone: 'warning',
        message: `Credit balance is below your alert threshold (${spend.balance.toLocaleString()} of ${spend.threshold.toLocaleString()}).`,
        actionLabel: 'Top up',
        target: 'billing',
      })
    }
    if (isPlanMode && sub?.status === 'trialing') {
      alerts.push({
        id: 'trial',
        tone: 'warning',
        message: 'Your trial ends soon — add a payment method to keep access.',
        actionLabel: 'Add payment',
        target: 'billing',
      })
    } else if (isPlanMode && sub?.cancel_at_period_end) {
      alerts.push({
        id: 'canceling',
        tone: 'warning',
        message: "Your subscription ends at the period's end.",
        actionLabel: 'Resume',
        target: 'billing',
      })
    }
    const hot = (budgets ?? [])
      .filter((b) => b.is_active !== false && b.limit > 0 && b.spent / b.limit >= 0.9)
      .sort((a, b) => b.spent / b.limit - a.spent / a.limit)[0]
    if (hot) {
      const label = hot.project_name || hot.member_email || 'All members'
      const pct = Math.round((hot.spent / hot.limit) * 100)
      alerts.push({
        id: 'budget',
        tone: pct >= 100 ? 'danger' : 'warning',
        message: `Budget "${label}" is ${pct}% spent this period.`,
        actionLabel: 'Adjust',
        target: 'budgets',
      })
    }
  }

  if (caps.canManageMembers && pendingInvites > 0) {
    alerts.push({
      id: 'pending',
      tone: 'warning',
      message: `${pendingInvites} ${pendingInvites === 1 ? 'person is' : 'people are'} pending invitation.`,
      actionLabel: 'Review',
      target: 'members',
    })
  }

  return alerts.sort((a, b) => (a.tone === 'danger' ? 0 : 1) - (b.tone === 'danger' ? 0 : 1))
}
