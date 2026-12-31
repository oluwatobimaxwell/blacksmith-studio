import { useConversationNotices } from '@/api/ws-v2'

/** Keeps unread badges and previews live. Renders nothing. */
export function LiveConversationNotices({ userId }: { userId: number }) {
  useConversationNotices(userId)
  return null
}
