import type { FlowAsked, TaskMessage } from '@blacksmith/api'
import type { ConversationAttachment } from '@blacksmith/ui-kit'
import { storedFileAttachment } from '@blacksmith/common/utils'

/** Something a person said in a chat, whatever kind of chat it was said in. */
export interface SentMessage {
  id: string
  /** Who said it, or null when not known. */
  authorId: number | null
  authorName: string | null
  body: string
  attachments: ConversationAttachment[]
  sentAt: string
  /** What Flow asked a stage's agent, when Flow sent it in the person's name; null for their own words. */
  flow: FlowAsked | null
  /** The run that read it; null until one has. */
  runId: string | null
}

/** A code chat's message as a sent message. */
export function sentMessageOf(message: TaskMessage): SentMessage {
  return {
    id: message.id,
    authorId: message.author?.id ?? null,
    authorName: message.author?.name ?? null,
    body: message.body,
    attachments: message.attachments.map(storedFileAttachment),
    sentAt: message.created_at,
    flow: message.flow ?? null,
    runId: message.run ?? null,
  }
}
