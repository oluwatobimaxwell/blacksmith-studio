import { revokeOptimisticPreviews } from '@blacksmith/common/utils'
import { useOutboxStore } from './outbox-store'
import type { PendingMessage } from './pending-message'

/** A chat's pending messages changed to those `next` leaves; nobody told when it leaves them as they were. */
export function changePending(chatId: string, next: (was: PendingMessage[]) => PendingMessage[]) {
  useOutboxStore.setState((state) => {
    const was = state.pending[chatId] ?? []
    const left = next(was)
    if (left === was) return state
    const { [chatId]: _was, ...others } = state.pending
    return { pending: left.length ? { ...others, [chatId]: left } : others }
  })
}

/** Those `goes` picks out, their pictures' browser copies let go. */
export function dropPending(chatId: string, goes: (message: PendingMessage) => boolean) {
  changePending(chatId, (was) => {
    const gone = was.filter(goes)
    if (!gone.length) return was
    gone.forEach((each) => revokeOptimisticPreviews(each.attachments))
    return was.filter((each) => !gone.includes(each))
  })
}
