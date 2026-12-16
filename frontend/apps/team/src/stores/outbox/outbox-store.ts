import { create } from 'zustand'
import type { PendingMessage } from './pending-message'

export interface OutboxState {
  /** Each chat's messages sent and not yet shown back by the server, oldest first, by the chat's id. */
  pending: Record<string, PendingMessage[]>
}

/** The messages on their way, by chat, for as long as the app is open: a chat left and come back to still shows what
 *  it was sending. Not kept between visits, as files cannot be. Read through `usePending`, changed through
 *  `outboxActions`; not exported past the folder. */
export const useOutboxStore = create<OutboxState>(() => ({ pending: {} }))
