import type { ConversationMessage } from '@blacksmith/ui-kit'
import type { OutgoingMessage } from '../outgoing-message'
import { sentPlainMessage } from './sent-plain-message'

/** A person's message in a plain chat that the server has not shown back yet, as an outgoing message. */
export function outgoingPlainMessage(message: ConversationMessage): OutgoingMessage {
  const sent = sentPlainMessage(message)
  return {
    key: message.id,
    body: sent.body,
    attachments: sent.attachments,
    status: message.isFailed ? 'failed' : 'sending',
    error: message.failureReason ?? '',
    isUploading: false,
  }
}

/** Whether a person's message in a plain chat is still on its way, or did not go. */
export const isOutgoing = (message: ConversationMessage) => Boolean(message.isPending || message.isFailed)
