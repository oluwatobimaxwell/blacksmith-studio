import { useOutboxStore } from './outbox-store'
import { changePending, dropPending } from './change-pending'
import { pendingOf } from './pending-of'
import type { PendingMessage } from './pending-message'

/** Sending, failing and letting go of a chat's messages from anywhere, a mutation's answer arriving after the chat
 *  was left included, without subscribing. */
export const outboxActions = {
  get: (chatId: string, key: string) => pendingOf(useOutboxStore.getState(), chatId).find((each) => each.key === key),
  add: (chatId: string, message: PendingMessage) => changePending(chatId, (was) => [...was, message]),
  update: (chatId: string, key: string, patch: Partial<PendingMessage>) =>
    changePending(chatId, (was) =>
      was.some((each) => each.key === key) ? was.map((each) => (each.key === key ? { ...each, ...patch } : each)) : was,
    ),
  discard: (chatId: string, key: string) => dropPending(chatId, (each) => each.key === key),
  /** Those the server has shown back among the chat's messages go: the one place that is decided. */
  settle: (chatId: string, messages: readonly { id: string }[]) => {
    const waiting = pendingOf(useOutboxStore.getState(), chatId).filter((each) => each.messageId)
    if (!waiting.length) return
    const arrived = new Set(messages.map((message) => message.id))
    dropPending(chatId, (each) => !!each.messageId && arrived.has(each.messageId))
  },
}
