import type { ComposerSendPayload, ConversationMessage } from '@blacksmith/ui-kit'

export interface ThreadHumanSender {
  id: number
  name: string
  initials?: string | null
  avatar_url?: string | null
}

export interface RetryPayload {
  text: string
  attachments: File[]
  mentionedSlug?: string
}

export interface OptimisticTurn {
  conversationId: string
  /** Cleared once the server echoes the message back, while the turn
   *  itself stays alive so `pendingAgent` can outlive the echo. */
  userMsg: ConversationMessage | null
  pendingAgent: ConversationMessage | null
  sentAt: string
  retryPayload: RetryPayload
}

export interface UseConversationThreadResult {
  displayMessages: ConversationMessage[]
  allMessages: ConversationMessage[]
  isLoadingMessages: boolean
  isSending: boolean
  /** Global thread error (message-list fetch failure). Per-message
   *  send failures are surfaced on the bubble itself via
   *  `message.isFailed` + `retryMessage`, not through this field. */
  errorMessage: string | null
  onSend: (payload: ComposerSendPayload) => Promise<void>
  /** Retry the last-failed optimistic send. No-op when the given
   *  `messageId` isn't the currently-failed one. */
  retryMessage: (messageId: string) => void
  /** Edit the text of one's own message (human DM). The refetch driven
   *  by the mutation's cache invalidation lands the new text + marker. */
  editMessage: (messageId: string, text: string) => void
  /** Unsend one's own message (human DM) — soft-deletes into a
   *  tombstone. */
  unsendMessage: (messageId: string) => void
  /** Ask the agent again about a message it never answered. Resumes
   *  the saved message server-side, so it never duplicates the bubble.
   *  `undefined` where there's no agent to answer. */
  retryTurn?: (messageId: string) => void
  /** Rewrite that message's text, then ask again. */
  editRetry?: (messageId: string, text: string) => void
  hasOlder: boolean
  isFetchingOlder: boolean
  onLoadOlder: () => void
  /** Distinct human teammates (other than the viewer) who've posted in
   *  this thread — used to build their participant bubbles. */
  humanSenders: ThreadHumanSender[]
}
