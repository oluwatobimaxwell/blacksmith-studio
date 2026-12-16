import { useOutboxStore } from './outbox-store'
import { pendingOf } from './pending-of'

/** A chat's messages on their way, redrawing only whoever reads them, and only as that chat's change. */
export function usePending(chatId: string) {
  return useOutboxStore((state) => pendingOf(state, chatId))
}
