import type { Params } from 'react-router-dom'

/** A chat message sent from an environment's page in Infrastructures. A type, not an interface, so it is sent as the
 *  open object the API takes. */
export type InfrastructuresChatView = {
  kind: 'infrastructures'
  environment: string
  page?: 'overview' | 'deployments' | 'variables' | 'settings' | 'servers'
  server?: string
}

/** A sprint's page. */
export type SprintChatView = { kind: 'sprint'; sprint: string }

/** A ticket's page, or its studio. */
export type TaskChatView = { kind: 'task'; task: string }

/** The project's backlog. */
export type BacklogChatView = { kind: 'backlog' }

/** The project's codebase: its map, or its studio. */
export type CodebaseChatView = { kind: 'codebase' }

/** The Docs page: the doc in the app open on it, or the one in the repository by its path. */
export type DocsChatView = { kind: 'docs'; doc?: string; path?: string }

/** The Security center. */
export type SecurityChatView = { kind: 'security' }

/** A task's editor: a saved one, or a new one on its sprint. */
export type TaskWritingChatView = { kind: 'task_writing'; sprint: string; task?: string }

/** A sprint plan's editor. */
export type SprintWritingChatView = { kind: 'sprint_writing'; sprint: string }

/** The page a chat message is sent from, by its kind; each kind's fields are its own. Add a kind here, and its reader
 *  on the server. */
export type ChatView =
  | InfrastructuresChatView
  | SprintChatView
  | TaskChatView
  | BacklogChatView
  | CodebaseChatView
  | DocsChatView
  | SecurityChatView
  | TaskWritingChatView
  | SprintWritingChatView

/** What a route puts in its `handle` to say which page it is, read from its address. */
export interface ChatViewHandle {
  chatView: (params: Params) => ChatView | undefined
}
