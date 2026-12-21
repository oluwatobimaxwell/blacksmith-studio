import type { NewChat, NewChatsState } from './new-chats-store'

/** The new chat of this id while it is not made yet: nothing is read from the server for it. Null for any other. */
export const unmadeOf = (state: NewChatsState, chatId: string): NewChat | null =>
  Object.values(state.chats).find((chat) => chat.id === chatId && !chat.isMade) ?? null
