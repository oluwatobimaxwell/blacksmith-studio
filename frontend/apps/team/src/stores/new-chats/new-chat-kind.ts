/** Which of a project's new chats: a code chat, or a plain chat with the agent. */
export type NewChatKind = 'code' | 'plain'

/** Where the store keeps a project's new chat of a kind. */
export const newChatKey = (projectId: string, kind: NewChatKind) => `${kind}:${projectId}`
