import type { SessionApp } from '@blacksmith/api'
import { newChatKey, type NewChatKind } from './new-chat-kind'
import { useNewChatsStore, type NewChat } from './new-chats-store'
import { unmadeOf } from './unmade-of'

/** The new chat of this id, if it is one. */
const newChatOf = (chatId: string) =>
  Object.values(useNewChatsStore.getState().chats).find((chat) => chat.id === chatId) ?? null

const change = (chatId: string, patch: (chat: NewChat) => Partial<NewChat>) => {
  const chat = newChatOf(chatId)
  if (!chat) return
  const key = newChatKey(chat.projectId, chat.kind)
  useNewChatsStore.setState(({ chats }) => ({ chats: { ...chats, [key]: { ...chat, ...patch(chat) } } }))
}

/** Starting, choosing for, making and letting go of each project's new chats, from anywhere, without subscribing. */
export const newChatActions = {
  /** The project's new chat of the kind, given its id the first time it is asked for. */
  open: (projectId: string, kind: NewChatKind): string => {
    const key = newChatKey(projectId, kind)
    const kept = useNewChatsStore.getState().chats[key]
    if (kept) return kept.id
    const id = crypto.randomUUID()
    useNewChatsStore.setState(({ chats }) => ({
      chats: { ...chats, [key]: { id, projectId, kind, isMade: false, base: '', apps: [] } },
    }))
    return id
  },
  /** The new chat of this id while it is not made yet, with what it is made with; null for any other. */
  unmade: (chatId: string) => unmadeOf(useNewChatsStore.getState(), chatId),
  setBase: (chatId: string, base: string) => change(chatId, () => ({ base })),
  addApp: (chatId: string, app: SessionApp) =>
    change(chatId, (chat) => ({ apps: [...chat.apps.filter((each) => each.id !== app.id), app] })),
  removeApp: (chatId: string, appId: string) =>
    change(chatId, (chat) => ({ apps: chat.apps.filter((each) => each.id !== appId) })),
  /** The new chat made on the server: its reads may go. */
  made: (chatId: string) => change(chatId, () => ({ isMade: true })),
  /** The made chat shown as itself, so the project's next new chat of its kind is another. */
  forget: (chatId: string) => {
    const chat = newChatOf(chatId)
    if (!chat?.isMade) return
    const { [newChatKey(chat.projectId, chat.kind)]: _forgotten, ...others } = useNewChatsStore.getState().chats
    useNewChatsStore.setState({ chats: others })
  },
}
