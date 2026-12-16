import type { Message } from '@blacksmith/api'

/** The `data` of an `EventType.Conversation` message: a chat message, whole, as the API returns it. */
export interface ConversationEvent {
  action: 'created' | 'updated'
  message: Message
}

/** The `data` of an `EventType.Conversation` message on your own `user:<id>` channel: a conversation you are in moved. */
export interface ConversationNotice {
  action: 'created' | 'updated'
  conversation_id: string
  project_id: string | null
}

/** The `data` of an `EventType.ConversationTyping` message: the reply an agent's run
 *  is writing, whole so far, or '' once it has been sent as a message. */
export interface ConversationTypingEvent {
  action: 'typing'
  run_id: string
  agent_slug: string
  text: string
}

/** A reply being written right now, by the run writing it. */
export interface LiveReply {
  runId: string
  agentSlug: string
  text: string
}
