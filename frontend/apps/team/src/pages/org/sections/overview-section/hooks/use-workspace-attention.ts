import { useMemo } from 'react'
import { toAttentionItems, type AttentionItem } from '@blacksmith/common'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useOrgContext } from '../../../components/org-context'
import { ALERT_TARGET_PATH } from '../utils'
import { useOrgAlerts } from './use-org-alerts'

/** The workspace's own alerts (billing, budgets, invites), each leading to the page that fixes it. None for someone
 *  who may not act on them. */
export function useWorkspaceAttention(): AttentionItem[] {
  const { workspaceId } = useOrgContext()
  const { alerts } = useOrgAlerts(workspaceId)
  const p = useBuildPath()
  return useMemo(() => toAttentionItems(alerts, (alert) => p.build(ALERT_TARGET_PATH[alert.target])), [alerts, p])
}
