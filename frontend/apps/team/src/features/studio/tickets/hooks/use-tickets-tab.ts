import { useStudioField } from '@/stores'
import { asTicketsTab } from '../utils/tickets-tabs'

/** Whether a chat's Tickets tab shows the project's work or the tickets the chat works, kept with the chat's view. */
export function useTicketsTab(sessionId: string) {
  const [tab, setTab] = useStudioField(sessionId, 'tickets')
  return { tab: asTicketsTab(tab), setTab }
}
