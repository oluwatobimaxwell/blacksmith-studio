import { useLayoutEffect } from 'react'
import { toApiMutationError, type TaskMessage } from '@blacksmith/api'
import type { ChatView } from '@blacksmith/common/chat-view'
import { useGrantedUpload } from '@blacksmith/common/queries/uploads'
import { allOf } from '@blacksmith/common/utils'
import { chatOwnerId, usePostChatMessage, type ChatTarget } from '@/api/hooks/chat'
import { useHandInTicket, useMakeNewChat } from '@/api/hooks/project-sessions'
import { useStableCallback } from '@/shared/hooks'
import { outboxActions, pendingMessage, usePending, type PendingMessage } from '@/stores'
import { briefOf } from '../utils/task-brief'
import type { TicketRef } from '../../composer/utils/ticket-ref'

/**
 * Sending without waiting: a message shows in the chat the moment it is sent
 * and is posted in the background, its files uploaded first, straight to the
 * bucket. It gives way to the server's copy when that arrives, or stays with
 * what went wrong, to be sent again or removed. A ticket handed to a codebase
 * chat goes the same way, shown as its brief while the server claims it.
 * Kept in the outbox store by chat, so a chat left and come back to still
 * shows what it was sending, and the answer lands there meanwhile. A new chat
 * is made first, on its first message.
 */
export function usePendingMessages(target: ChatTarget, messages: readonly TaskMessage[], view?: ChatView) {
  const chatId = chatOwnerId(target)
  const post = usePostChatMessage(target)
  const handing = useHandInTicket(target.kind === 'session' ? target.sessionId : '')
  const upload = useGrantedUpload('task_message')
  const make = useMakeNewChat(target)
  const pending = usePending(chatId)

  // Before paint, so a message never shows twice: pending and as the server's copy.
  useLayoutEffect(() => outboxActions.settle(chatId, messages), [chatId, messages, pending])

  /** The chat made, if it is new; its files up next, unless they went up on an earlier try; then the message, kept or
   *  failed. */
  const deliver = (message: PendingMessage) => {
    const update = (patch: Partial<PendingMessage>) => outboxActions.update(chatId, message.key, patch)
    const fail = (error: Error) => update({ status: 'failed', error: toApiMutationError(error).message })
    make({ onSuccess: () => carry(message, update, fail), onError: fail })
  }
  const carry = (
    message: PendingMessage,
    update: (patch: Partial<PendingMessage>) => void,
    fail: (error: Error) => void,
  ) => {
    const submit = (uploadIds: string[]) => {
      const callbacks = { onSuccess: (saved?: TaskMessage) => update({ messageId: saved?.id ?? null }), onError: fail }
      if (message.ticket) return handing.handIn(message.ticket.id, message.ticket.note, callbacks)
      post.send({ body: message.body, uploadIds, designNoteIds: message.designNoteIds, view }, callbacks)
    }
    if (message.uploadIds) return submit(message.uploadIds)
    allOf<string>(
      message.files.map((file) => (callbacks) => upload(file, chatId, callbacks)),
      {
        // Up in the bucket, the files are let go: a retry posts the uploads.
        onSuccess: (uploadIds) => {
          update({ uploadIds, files: [] })
          submit(uploadIds)
        },
        onError: fail,
      },
    )
  }
  const enqueue = (message: PendingMessage) => {
    outboxActions.add(chatId, message)
    deliver(message)
  }

  const send = useStableCallback((text: string, files: File[] = [], designNoteIds: string[] = []) => {
    const body = text.trim()
    if (!body && !files.length) return
    enqueue(pendingMessage(body, files, { designNoteIds }))
  })
  /** A ticket handed to the chat to work, with what the person wrote. */
  const sendTicket = useStableCallback((ticket: TicketRef, note: string) =>
    enqueue(pendingMessage(briefOf(ticket, note), [], { ticket: { id: ticket.id, note } })),
  )
  const retry = useStableCallback((key: string) => {
    const message = outboxActions.get(chatId, key)
    if (!message) return
    outboxActions.update(chatId, key, { status: 'sending', error: '' })
    deliver(message)
  })
  const discard = useStableCallback((key: string) => outboxActions.discard(chatId, key))

  return {
    /** Sent and not yet shown back by the server, oldest first. */
    pending,
    send,
    sendTicket,
    retry,
    discard,
  }
}
