import { useMemo } from 'react'
import { useBillingMode } from '@/api/hooks/billing'
import { useOrgCapabilities } from '@/api/hooks/organizations'
import { useCurrentWorkspace } from '@/shared/hooks'
import { visibleOrgSections } from '../utils/visible-org-sections'

/** The workspace's sections this person may see: what the sidebar and the account menu both list. */
export function useVisibleOrgSections() {
  const { workspaceId } = useCurrentWorkspace()
  const caps = useOrgCapabilities(workspaceId)
  // Only those who look after billing need to know what the workspace buys.
  const { mode } = useBillingMode(caps.can('can_manage_billing') ? workspaceId : undefined)

  return useMemo(
    () => ({ workspaceId: workspaceId ?? '', sections: visibleOrgSections({ can: caps.can, billingMode: mode }) }),
    [workspaceId, caps.can, mode],
  )
}
