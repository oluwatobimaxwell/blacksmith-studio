import { useOverview } from '@/pages/project'
import { CHAT_RECENT_SHOWN, chatRecentTickets } from '../utils/chat-recent-tickets'

/** What an unstarted chat offers to start from, as the project's overview has it: the first tickets waiting on the
 *  reader, then the artifacts changed last. */
export function useChatRecent() {
  const overview = useOverview()
  return {
    tickets: chatRecentTickets(overview.needs),
    docs: overview.recentDocs.slice(0, CHAT_RECENT_SHOWN),
    isLoading: overview.isLoading,
  }
}
