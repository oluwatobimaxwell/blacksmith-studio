import type { SessionApp } from '@blacksmith/api'
import { createKeptStore } from '../persistence'
import type { NewChatKind } from './new-chat-kind'
import { NEW_CHATS_KEY } from './new-chats-key'

/** A project's new chat of a kind: the id it is made with on its first message, whether that has happened, and, for a
 *  code chat, what is chosen for it meanwhile, which it is made with. */
export interface NewChat {
  id: string
  projectId: string
  kind: NewChatKind
  isMade: boolean
  /** The branch its work starts from; '' for the repository's default. */
  base: string
  /** The Studio apps it works on too. */
  apps: SessionApp[]
}

export interface NewChatsState {
  /** Each project's new chat of each kind, by `newChatKey`. */
  chats: Record<string, NewChat>
}

/** Each project's new chats, kept between visits so one left and come back to is the same. Read through
 *  `useNewChat` and `useIsMadeChat`, changed through `newChatActions`; not exported past the folder. */
export const { useStore: useNewChatsStore } = createKeptStore<NewChatsState>({
  name: NEW_CHATS_KEY,
  initial: { chats: {} },
  version: 3,
})
