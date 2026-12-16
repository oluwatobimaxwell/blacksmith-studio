import { useMemo } from 'react'
import type { AgentProposal } from '@blacksmith/api'
import type { ChatTarget } from '@/api/hooks/chat'
import { useArtifactsWork } from '../../artifacts/hooks/use-artifacts-work'
import type { TimelineItem } from '../../conversation/utils/timeline-types'
import { useInfrastructuresWork } from '../../infrastructures/hooks/use-infrastructures-work'
import { useSecurityWork } from '../../security/hooks/use-security-work'
import type { ChatWorkArea } from '../utils/chat-work'

/** What the chat worked on in the studio's other tabs, a section each, in the tabs' order; a tab it has not touched
 *  is left out. Each tab owns its section; another is one more hook here. */
export function useChatWork(
  projectId: string,
  target: ChatTarget,
  { items, proposals }: { items: readonly TimelineItem[]; proposals: readonly AgentProposal[] },
): ChatWorkArea[] {
  const artifacts = useArtifactsWork(target)
  const infrastructures = useInfrastructuresWork(target, proposals)
  const security = useSecurityWork(projectId, target, items)
  return useMemo(
    () => [artifacts, infrastructures, security].filter((area) => area.items.length > 0),
    [artifacts, infrastructures, security],
  )
}
