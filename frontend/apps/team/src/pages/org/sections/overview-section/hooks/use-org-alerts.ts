import { useMemo } from 'react'
import { useCreditBudgets, useSubscription } from '@/api/hooks/billing'
import { useMemberSummary, useOrgCapabilities } from '@/api/hooks/organizations'
import { useTeamSpend } from './use-team-spend'
import { deriveTeamAlerts, type TeamAlert } from '@blacksmith/common/workspace-alerts'
import { ALERT_TARGET_PATH } from '../utils'

export { ALERT_TARGET_PATH }
export type { TeamAlert }

export interface OrgAlertsResult {
  /** Every "needs attention" alert for this org, danger-first. */
  alerts: TeamAlert[]
  /** The most important one (danger before warning) — what the
   *  workspace rail badge + org popmenu surface. Null when the org
   *  is clear. */
  topAlert: TeamAlert | null
  hasAlerts: boolean
  isLoading: boolean
}

/**
 * Per-org "needs attention" alerts, keyed by org id — what the
 * workspace rail badges and the org popmenu read.
 *
 * Keyed by id rather than "the current org", which is what lets the
 * rail show a dot for a workspace you are not in. Alerts are
 * capability-gated, so a non-manager resolves to none.
 */
export function useOrgAlerts(orgId: string | undefined): OrgAlertsResult {
  const caps = useOrgCapabilities(orgId)
  const billingOrgId = caps.canManageBilling ? orgId : undefined

  const subscription = useSubscription(orgId)
  const budgets = useCreditBudgets(billingOrgId)
  const spend = useTeamSpend(billingOrgId)
  // An aggregate, where this used to read the managers and the
  // enrollments in full to count the invitations among them.
  const members = useMemberSummary(orgId, {
    enabled: caps.canManageMembers,
  })

  const alerts = useMemo(
    () =>
      deriveTeamAlerts({
        caps: {
          canManageBilling: caps.canManageBilling,
          canManageMembers: caps.canManageMembers,
          canManageTeamProjects: caps.canManageTeamProjects,
        },
        spend,
        subscription: subscription.data,
        pendingInvites: members.summary?.invited ?? 0,
        budgets: budgets.data,
      }),
    [
      caps.canManageBilling,
      caps.canManageMembers,
      caps.canManageTeamProjects,
      spend,
      subscription.data,
      members.summary?.invited,
      budgets.data,
    ],
  )

  return {
    alerts,
    topAlert: alerts[0] ?? null,
    hasAlerts: alerts.length > 0,
    isLoading: subscription.isLoading || budgets.isLoading,
  }
}
