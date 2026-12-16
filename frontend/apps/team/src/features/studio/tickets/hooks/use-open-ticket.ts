import { useStudioField } from '@/stores'

/** The ticket open whole in a chat's Tickets tab, kept with the chat's view; none for the list. */
export function useOpenTicket(sessionId: string) {
  const [taskId, open] = useStudioField(sessionId, 'ticket')
  return { taskId: taskId || null, open, close: () => open('') }
}
