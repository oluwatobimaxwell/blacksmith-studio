import { useApiMutation, type ServerCommand } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatServerCommandEndpoints } from './chat-server-command-endpoints'
import { useChatQuery } from './use-chat-query'

/** The same empty list on every render, so what is worked out from it is not worked out again. */
const NONE: ServerCommand[] = []

/** The chat's commands for the server, newest first, for the first paint; the project's channel sends each change
 *  after. */
export function useChatServerCommands(target: ChatTarget) {
  const api = chatServerCommandEndpoints(target)
  return useChatQuery(target, { queryKey: api.listKey, queryFn: ({ signal }) => api.list(signal) }).data ?? NONE
}

/** Allowing a command runs it on the server; declining tells the teammate it did not run. */
export function useAnswerServerCommand(target: ChatTarget) {
  const api = chatServerCommandEndpoints(target)
  return useApiMutation({
    mutationFn: ({ commandId, isAllowed }: { commandId: string; isAllowed: boolean }) =>
      isAllowed ? api.allow(commandId) : api.decline(commandId),
    invalidateKeys: [[...api.listKey]],
  })
}
