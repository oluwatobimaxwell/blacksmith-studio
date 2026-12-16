import {
  projectSessionsServerCommandsAllowCreate,
  projectSessionsServerCommandsDeclineCreate,
  projectSessionsServerCommandsList,
  projectSessionsServerCommandsListQueryKey,
  tasksServerCommandsAllowCreate,
  tasksServerCommandsDeclineCreate,
  tasksServerCommandsList,
  tasksServerCommandsListQueryKey,
  type ServerCommand,
} from '@blacksmith/api'
import type { ChatTarget } from './chat-target'

const sure = { throwOnError: true } as const

/** The commands a ticket's or a chat's teammate asked to run on the server: the one place that chooses the ticket's
 *  endpoints or the session's. */
export interface ChatServerCommandEndpoints {
  listKey: readonly unknown[]
  list: (signal?: AbortSignal) => Promise<ServerCommand[]>
  allow: (commandId: string) => Promise<ServerCommand>
  decline: (commandId: string) => Promise<ServerCommand>
}

export function chatServerCommandEndpoints(target: ChatTarget): ChatServerCommandEndpoints {
  if (target.kind === 'task') {
    const path = { id: target.taskId }
    return {
      listKey: tasksServerCommandsListQueryKey({ path }),
      list: async (signal) => (await tasksServerCommandsList({ path, signal, ...sure })).data,
      allow: async (commandId) =>
        (await tasksServerCommandsAllowCreate({ path: { ...path, command_id: commandId }, ...sure })).data,
      decline: async (commandId) =>
        (await tasksServerCommandsDeclineCreate({ path: { ...path, command_id: commandId }, ...sure })).data,
    }
  }
  const path = { id: target.sessionId }
  return {
    listKey: projectSessionsServerCommandsListQueryKey({ path }),
    list: async (signal) => (await projectSessionsServerCommandsList({ path, signal, ...sure })).data,
    allow: async (commandId) =>
      (await projectSessionsServerCommandsAllowCreate({ path: { ...path, command_id: commandId }, ...sure })).data,
    decline: async (commandId) =>
      (await projectSessionsServerCommandsDeclineCreate({ path: { ...path, command_id: commandId }, ...sure })).data,
  }
}
