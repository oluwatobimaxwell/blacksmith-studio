import type { LucideIcon } from 'lucide-react'

/**
 * Public types for the `Conversation` organism.
 *
 * Designed to map cleanly to our AI backend payload but kept generic so
 * the same component renders human↔human group chats, channels, or any
 * other message stream we add later.
 */

import type { ReactNode } from 'react'

/** Anthropic-style content block. Mirrors what the backend persists. */
export type ContentBlock =
  | { type: 'text'; text: string }
  | {
      type: 'tool_use'
      id: string
      name: string
      input: Record<string, unknown>
    }
  | {
      type: 'tool_result'
      tool_use_id: string
      content: string
      is_error?: boolean
    }

/** A way out of a failed send. `href` navigates; the label is the
 *  whole affordance, so it has to name the destination. */
export interface MessageFailureAction {
  label: string
  href: string
}

/** A participant the message can be attributed to. Humans and agents
 *  share this shape so the bubble doesn't care which is which. */
export interface Participant {
  /** Stable identifier matching `ConversationMessage.senderId`. */
  id: string
  name: string
  /** Sub-title shown next to the name on the first message in a group. */
  role?: string
  /** 1–2 characters rendered inside the avatar circle as fallback when
   *  `avatarSrc` is unset or the image fails to load. */
  avatarLabel: string
  /** Optional avatar image. When set, renders the image inside the
   *  avatar circle; the `avatarLabel` is used as the alt text and as
   *  the fallback if the image fails. */
  avatarSrc?: string
  /** Visual tone of the avatar bubble. `agent` reads as warm-accent, `user`
   *  as cool-neutral, `system` as muted. Defaults to `user`. */
  tone?: 'agent' | 'user' | 'system'
}

/** A file attached to a message. Optimistic bubbles set `previewUrl`
 *  from a local `URL.createObjectURL`; real messages set `url` from
 *  the server. Either is sufficient to render the chip. */
export interface ConversationAttachment {
  id: string
  name: string
  contentType?: string
  size?: number
  url?: string
  previewUrl?: string
}

/** Something in the app a message is about, such as a doc dropped on the chat: a card above its words. */
/** Words a message is about, quoted above it, such as the text a comment was left on. */
export interface ConversationQuote {
  /** What the quote is, such as "Comment on". */
  label: string
  text: string
}

export interface ConversationReference {
  id: string
  title: string
  /** Under the title: what it is, or where it is kept. */
  detail?: string
  /** `doc` for one written here, `code` for one kept in the repository, `log` for lines of a log. */
  kind: 'doc' | 'code' | 'log'
  /** Its own glyph and the colour its tile is tinted, where its kind's quiet one says too little. */
  mark?: { icon: LucideIcon; color: string }
  /** Where it opens. Absent, the card only names it. */
  href?: string
  /** Opens it in place, instead of going to `href`. */
  onOpen?: () => void
}

/** Something a teammate suggested the reader learn, attached to the
 *  turn where they said so. Travels on the message the same way a file
 *  does — the server sends it inline, and the bubble renders it. */
export interface ConversationLearningSuggestion {
  id: string
  /** Card title, in the reader's language. */
  label: string
  /** Why it was raised, in the teammate's own words. The payload: the
   *  label on its own is trivia. */
  reason: string
  /** Where they can actually go and learn it, best first. */
  resources?: ConversationLearningResource[]
  /** An in-app page with more on the subject, when there is one.
   *  Resolved by the app — the same shape `MessageFailureAction.href`
   *  uses, so the organism carries a URL rather than a callback and
   *  knows nothing about routes. */
  topicHref?: string
}

/** One place to learn something. External, and always opened as such. */
export interface ConversationLearningResource {
  id: string
  title: string
  url: string
  /** `doc` | `spec` | `book` | `article` | `video` | `course`. */
  kind: string
  /** Rough time to get through it, when known. */
  minutes?: number | null
}

export interface ConversationMessage {
  id: string
  /** Resolved against the `participants` map on the parent component. */
  senderId: string
  contentBlocks: ContentBlock[]
  /** ISO 8601. Rendered as a relative time on the first message of a group. */
  createdAt: string
  /** Set true when the message failed to send. Bubble flips to danger styling
   *  and the parent can wire a `retry` action. */
  isFailed?: boolean
  /** Human-readable failure reason surfaced in the bubble's inline
   *  retry footer. Falls back to a generic copy when absent. Only
   *  read when `isFailed` is true. */
  failureReason?: string
  /** What the reader can do about the failure, when the server named
   *  something better than "try again" — a budget to raise, a wallet
   *  to top up. Rendered beside Retry. */
  failureAction?: MessageFailureAction
  /** Set true while a sent-by-the-current-user message is in flight. */
  isPending?: boolean
  /** Hide the avatar + meta line for this message. Used by the optimistic
   *  pending bubble in multi-agent channels where the eventual responder
   *  isn't known up-front — showing the wrong avatar/name would be
   *  misleading, so we render the typing indicator alone. */
  hideAttribution?: boolean
  /** Files attached to this turn. Rendered as chips above the text. */
  attachments?: ConversationAttachment[]
  /** What in the app this turn is about. Rendered as cards above the text. */
  references?: ConversationReference[]
  /** Words this turn is about, quoted above its text. */
  quote?: ConversationQuote
  /** Learning a teammate raised on this turn. Rendered as a card under
   *  the text, because it follows from what was said. */
  learningSuggestions?: ConversationLearningSuggestion[]
  /** The app's own record of this message, for what the app puts under one. */
  source?: unknown
  /** The sender edited this message in place — renders an "edited" marker
   *  next to the timestamp. */
  isEdited?: boolean
  /** The sender unsent this message — renders a muted tombstone instead
   *  of the content. Content blocks are expected to be empty. */
  isDeleted?: boolean
  /** What a tool call on this turn came to, keyed by the call's id. A
   *  call with no entry has not finished yet. */
  toolCards?: Record<string, ConversationToolCard>
}

/** A tool call's result, as much of it as its card shows. */
export interface ConversationToolCard {
  tool: string
  ok: boolean
  /** The tool's own sentence when it refused. */
  message?: string
  tasks?: { id: string; sprintId: string; code: string; title: string }[]
  /** Anything else the tool reported, as the server sent it, for the
   *  surface that knows what its own tools say. */
  data: Record<string, unknown>
}

/** Something to join to the bottom of a message's bubble, or `null`. */
export type MessageFooterRenderer = (message: ConversationMessage) => ReactNode

/** Callback for a `tool_use` block. Return a node to render *instead of*
 *  the raw tool block (e.g. `<PlanCard />`), or `null` to hide it entirely. */
export type ToolUseRenderer = (
  block: Extract<ContentBlock, { type: 'tool_use' }>,
  message: ConversationMessage,
) => ReactNode
