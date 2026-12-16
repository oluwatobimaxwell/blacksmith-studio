import type { ConversationAttachment } from '@blacksmith/ui-kit'
import type { PendingMessage } from '@/stores'

/** A message a person sent that the chat has not shown back yet: on its way, or not sent, and why. */
export interface OutgoingMessage {
  key: string
  body: string
  attachments: ConversationAttachment[]
  status: 'sending' | 'failed'
  /** Why it was not sent, when it failed. */
  error: string
  /** Its files are still going up. */
  isUploading: boolean
}

/** A code chat's message in its outbox as an outgoing message. */
export function outgoingOf(pending: PendingMessage): OutgoingMessage {
  return {
    key: pending.key,
    body: pending.body,
    attachments: pending.attachments,
    status: pending.status,
    error: pending.error,
    isUploading: pending.files.length > 0 && !pending.uploadIds,
  }
}

/** Whether two outgoing messages show the same. */
export function sameOutgoing(a: OutgoingMessage, b: OutgoingMessage): boolean {
  return (
    a.key === b.key &&
    a.status === b.status &&
    a.error === b.error &&
    a.isUploading === b.isUploading &&
    a.body === b.body
  )
}
