import { useDisclosure } from '@blacksmith/ui-kit'
import { formatCompactNumber } from '@blacksmith/common'
import type { ChatTarget } from '@/api/hooks/chat'
import { useSessionUsage } from './use-session-usage'

/** What the session has used, for the composer's tray, and the details it opens. */
export function useSessionUsageTray(projectId: string, target: ChatTarget) {
  const { usage } = useSessionUsage(projectId, target)
  return {
    usage,
    details: useDisclosure(),
    /** The session's tokens, or nothing before it has used any. */
    tokens: usage ? formatCompactNumber(usage.total.total_tokens) : '',
  }
}
