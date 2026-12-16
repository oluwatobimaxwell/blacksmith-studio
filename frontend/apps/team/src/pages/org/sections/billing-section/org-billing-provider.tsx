import { useMemo, type ReactNode } from 'react'
import { BillingConfigProvider, type BillingConfigValue } from '@blacksmith/common/settings/billing'
import { useCurrentWorkspace } from '@/shared/hooks'
import { Path, buildPath } from '@/router/paths'

/**
 * Feeds the shared billing pages the workspace and its
 * addresses: its billing pages in the settings modal.
 */
export function OrgBillingProvider({ children }: { children: ReactNode }) {
  const { workspaceId, workspace } = useCurrentWorkspace()
  const name = workspace?.name

  const value = useMemo<BillingConfigValue>(() => {
    const orgName = name ?? 'Workspace'
    const wsId = workspaceId ?? ''
    return {
      orgId: workspaceId,
      subscriptionPath: buildPath(Path.OrgSettingsBilling, wsId),
      budgetsPath: buildPath(Path.OrgSettingsBudgets, wsId),
      parentCrumbs: [
        {
          label: orgName,
          to: buildPath(Path.Overview, wsId),
        },
      ],
    }
  }, [workspaceId, name])

  return <BillingConfigProvider value={value}>{children}</BillingConfigProvider>
}
