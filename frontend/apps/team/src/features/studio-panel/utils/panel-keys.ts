/** The URL param naming the agent's chat the panel shows. */
export const CHAT_PARAM = 'chat'

/** Where whether the agent's panel is open is remembered, the same on every page. */
export const PANEL_OPEN_KEY = 'agent:panel-open'

/** Where the agent's panel's width is kept between visits, the same on every page. */
export const PANEL_WIDTH_KEY = 'agent:panel-width'

/** How wide the agent's panel opens. */
export const PANEL_WIDTH = { base: '100%', md: '440px' }

/** What the panel says while something is dragged over it. */
export const PANEL_DROP_LABEL = 'Drop it on the chat'

/** Where the plain chat the panel shows on a project is remembered: the one last open there. */
export function plainChatKey(projectId: string): string {
  return `agent:plain-chat:${projectId}`
}

/** Where what is dropped on the plain chat on a project waits, by kind, for the next message. */
export function plainChatAttachedKey(projectId: string, name: string): string {
  return `agent:plain-chat:${projectId}:${name}`
}

/** Whose draft the plain chat's box shows: the chat's own. */
export function plainChatDraftId(chatId: string): string {
  return `agent:plain-chat-draft:${chatId}`
}
