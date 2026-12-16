import { projectSessionsTicketsListOptions, useApiQuery } from '@blacksmith/api'

/** The tickets a codebase chat has worked, in the order they were handed to it. */
export function useSessionTickets(sessionId: string) {
  return useApiQuery({ ...projectSessionsTicketsListOptions({ path: { id: sessionId } }), enabled: Boolean(sessionId) })
}
