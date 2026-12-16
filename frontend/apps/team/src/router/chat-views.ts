import type { ChatViewHandle } from '@blacksmith/common/chat-view'

/** Each page's way of telling the agent where the person is, put in its route's `handle`; the deepest route that has
 *  one names the page a message is sent from. */
export const SPRINT_CHAT_VIEW: ChatViewHandle = {
  chatView: (params) => (params.sprintId ? { kind: 'sprint', sprint: params.sprintId } : undefined),
}

export const TASK_CHAT_VIEW: ChatViewHandle = {
  chatView: (params) => (params.taskId ? { kind: 'task', task: params.taskId } : undefined),
}

export const BACKLOG_CHAT_VIEW: ChatViewHandle = { chatView: () => ({ kind: 'backlog' }) }

export const CODEBASE_CHAT_VIEW: ChatViewHandle = { chatView: () => ({ kind: 'codebase' }) }

export const SECURITY_CHAT_VIEW: ChatViewHandle = { chatView: () => ({ kind: 'security' }) }

/** A task's editor: a saved task, or a new one on its sprint. */
export const TASK_WRITING_CHAT_VIEW: ChatViewHandle = {
  chatView: (params) =>
    params.sprintId
      ? { kind: 'task_writing', sprint: params.sprintId, ...(params.taskId && { task: params.taskId }) }
      : undefined,
}

/** A sprint plan's editor. */
export const SPRINT_WRITING_CHAT_VIEW: ChatViewHandle = {
  chatView: (params) => (params.sprintId ? { kind: 'sprint_writing', sprint: params.sprintId } : undefined),
}

/** The Docs page, the doc in the app it has open, or the repository's, by the path after `docs/code/`. */
export const DOCS_CHAT_VIEW: ChatViewHandle = {
  chatView: (params) => ({
    kind: 'docs',
    ...(params.docId && { doc: params.docId }),
    ...(params['*'] && { path: params['*'] }),
  }),
}
