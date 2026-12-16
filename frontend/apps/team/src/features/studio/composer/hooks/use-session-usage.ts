import { useChatUsage, type ChatTarget } from '@/api/hooks/chat'

/** What this chat's work has used, for the composer's usage tool, kept current by the project's channel. Null until
 *  anything is used. */
export function useSessionUsage(projectId: string, target: ChatTarget) {
  const { data } = useChatUsage(projectId, target)
  return { usage: data && data.total.calls > 0 ? data : null }
}
