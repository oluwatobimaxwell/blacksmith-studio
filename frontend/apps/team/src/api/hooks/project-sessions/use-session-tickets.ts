import { projectSessionsTicketsListOptions, useApiQuery } from '@blacksmith/api'
import { useIsMadeChat } from '@/stores'

/** The tickets a codebase chat has worked, in the order they were handed to it; none for a new one before its first
 *  message. */
export function useSessionTickets(sessionId: string) {
  const isMade = useIsMadeChat(sessionId)
  return useApiQuery({
    ...projectSessionsTicketsListOptions({ path: { id: sessionId } }),
    enabled: Boolean(sessionId) && isMade,
  })
}
