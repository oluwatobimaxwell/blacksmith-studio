import { useMemo } from 'react'
import type { ChatTarget } from '@/api/hooks/chat'
import { useOpenFixGroups } from '@/features/security/hooks'
import type { TimelineItem } from '../../conversation/utils/timeline-types'
import { handedThreats } from '../utils/handed-threats'
import { securityActions } from '../utils/security-actions'
import { securityWork } from '../utils/security-work'
import { useChatThreats } from './use-chat-threats'
import { useOpenSecurityTab } from './use-open-security-tab'

/** The chat's security work, as its details show it: the threats handed to it, marked once fixed or muted, and what
 *  its agent did to findings, read from its messages and steps as they arrive. */
export function useSecurityWork(projectId: string, target: ChatTarget, items: readonly TimelineItem[]) {
  const threats = useChatThreats(target)
  const openGroups = useOpenFixGroups(projectId, threats.length > 0)
  const open = useOpenSecurityTab(target)
  const found = securityActions(items)
  const foundKey = found.map((action) => action.id).join(',')
  // The chat's steps change with every one streamed: the section is built again only when one acts on findings.
  const actions = useMemo(() => found, [foundKey])
  return useMemo(
    () => securityWork(handedThreats(threats, openGroups), actions, open),
    [threats, openGroups, actions, open],
  )
}
