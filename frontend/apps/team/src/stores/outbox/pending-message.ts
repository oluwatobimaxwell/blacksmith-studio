import type { ConversationAttachment } from '@blacksmith/ui-kit'
import { buildOptimisticAttachments } from '@blacksmith/common/utils'

/** A message the developer sent that the server has not shown back yet. */
export interface PendingMessage {
  /** Ours, until the server gives it an id. */
  key: string
  body: string
  /** The files sent with it, to upload before it is posted. */
  files: File[]
  /** The files as the chat shows them meanwhile, images from the browser's own copy. */
  attachments: ConversationAttachment[]
  /** Design notes it passes on: their pictures go with it from the server. */
  designNoteIds: string[]
  /** The ticket it hands to the chat to work, with what the person wrote, its brief written by the server; none for a
   *  plain message. */
  ticket: { id: string; note: string } | null
  /** The files' uploads once they are in the bucket, so a retry posts without uploading again. */
  uploadIds: string[] | null
  status: 'sending' | 'failed'
  /** Why it was not sent, when it failed. */
  error: string
  sentAt: string
  /** The server's id, once it has it: the pending copy goes when the real one arrives. */
  messageId: string | null
}

/** A new message, on its way. */
export function pendingMessage(
  body: string,
  files: File[] = [],
  { designNoteIds = [], ticket = null }: { designNoteIds?: string[]; ticket?: PendingMessage['ticket'] } = {},
): PendingMessage {
  return {
    key: `pending:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
    body,
    files,
    attachments: buildOptimisticAttachments(files),
    designNoteIds,
    ticket,
    uploadIds: files.length ? null : [],
    status: 'sending',
    error: '',
    sentAt: new Date().toISOString(),
    messageId: null,
  }
}
