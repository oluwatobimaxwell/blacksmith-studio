import type { OutboxState } from './outbox-store'
import type { PendingMessage } from './pending-message'

const NONE: PendingMessage[] = []

/** A chat's pending messages, the same empty list while it has none. */
export const pendingOf = (state: OutboxState, chatId: string) => state.pending[chatId] ?? NONE
