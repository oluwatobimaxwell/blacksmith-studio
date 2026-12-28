import type { Message } from '@blacksmith/api'
import type { ConversationMessage } from '@blacksmith/ui-kit'
import type { SentMessage } from '../sent-message'

/** A person's message in a plain chat as a sent message: who said it from its record, when one came with it. */
export function sentPlainMessage(message: ConversationMessage): SentMessage {
  const record = message.source as Message | undefined
  const name = record?.sender?.name
  return {
    id: message.id,
    authorId: record?.sender_user ?? null,
    authorName: typeof name === 'string' ? name : null,
    body: message.contentBlocks.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('\n\n'),
    attachments: message.attachments ?? [],
    sentAt: message.createdAt,
    runId: null,
    flow: null,
  }
}
