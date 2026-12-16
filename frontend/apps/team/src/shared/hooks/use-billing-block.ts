import { useMemo } from 'react'
import type { QuotaAction } from '@blacksmith/api'
import { useOrgCapabilities } from '@/api/hooks/organizations'
import { describeQuotaFailure, type SendFailure } from '@blacksmith/common'
import { useCurrentProject, useDefaultWorkspaceId } from '@blacksmith/common/hooks'
import { useQuotaFailureHrefs } from './use-quota-failure-hrefs'

const ACTIONS: QuotaAction[] = ['edit_budget', 'top_up', 'upgrade_plan']
const ASK_SOMEONE = 'Ask an owner, admin, or billing manager to raise it.'

/**
 * The way past something billing stopped, for whoever is reading.
 *
 * A stored refusal names the lever, not the reader: the owner and the
 * wallet's holder read the same record. So who may pull it is settled
 * here, by the rule the server uses for a 402 — plans are self-serve,
 * budgets and credits belong to billing managers.
 */
export function useBillingBlock(action: string, detail: string): SendFailure | null {
  const hrefs = useQuotaFailureHrefs()
  const { workspaceId: fromUrl } = useCurrentProject()
  const fallback = useDefaultWorkspaceId()
  const { canManageBilling } = useOrgCapabilities(fromUrl || fallback)

  return useMemo(() => {
    const lever = ACTIONS.find((known) => known === action)
    if (!lever) return null
    const allowed = lever === 'upgrade_plan' || canManageBilling
    return describeQuotaFailure(
      { detail, resolution: { action: lever, allowed, reason: allowed ? '' : ASK_SOMEONE } },
      hrefs,
    )
  }, [action, detail, canManageBilling, hrefs])
}
