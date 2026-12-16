import { type ElementType, type ReactNode, type RefObject } from 'react'
import type { ComposerAttachmentOption, ComposerMentionApi, ComposerSendPayload } from '../composer'
import type { ConversationMessage, Participant, MessageFooterRenderer, ToolUseRenderer } from '../types'

export interface ConversationProps {
  messages: ConversationMessage[]
  /** Resolves to the participant whose bubbles should read as "the
   *  current user" (different tone). */
  currentUserId: string
  /** Map of senderId → Participant. Used for avatar / name / role. */
  participants: Record<string, Participant>

  /** Called when the user hits Send. Throw or reject to surface as an
   *  inline error on the optimistic message. */
  onSend: (payload: ComposerSendPayload) => void | Promise<void>
  /** If provided, the Send button morphs to a Stop button while
   *  `isSending` is true — useful for cancelling AI streams. */
  onStop?: () => void

  /** Initial-load spinner. Defaults to false. */
  isLoading?: boolean
  /** True while `onSend` is in flight. Composer's send button shows a
   *  spinner; the parent can also push a pending `ConversationMessage`. */
  isSending?: boolean

  /** Surfaced as a passive inline alert at the top of the thread. */
  errorMessage?: string | null
  /** Action label for `errorMessage`. Pair with `onErrorRetry`. */
  onErrorRetry?: () => void

  /** Slot rendered above the message list (e.g. context bar). */
  header?: ReactNode
  /** Override the default empty state (illustration + heading + body)
   *  with a custom node. Set to `null` to render nothing when empty. */
  emptyState?: ReactNode
  /** Title for the default empty state. Defaults to "Start the conversation". */
  emptyStateTitle?: ReactNode
  /** Description for the default empty state. */
  emptyStateDescription?: ReactNode

  composerPlaceholder?: string
  /** Nobody can write here. The composer is not rendered at all and
   *  `composerDisabledReason` takes its place: a greyed box in the
   *  spot an invitation goes is an invitation you cannot accept, and
   *  a dimmed border is a poor way to say why. */
  composerDisabled?: boolean
  /** Hide the composer while the thread has no messages, so an empty
   *  state that carries its own call to action is the single next action
   *  on the screen. Resolved here because this is where emptiness is
   *  already decided — a caller re-deriving it from the same `messages`
   *  array got a second, subtly different answer (it had no loading
   *  guard, so the composer vanished mid-load too). Distinct from
   *  `composerDisabled`: this one says nothing about why, because the
   *  empty state it defers to is already saying it. */
  hideComposerWhenEmpty?: boolean
  /** Another place to write is open in the thread, such as a form inside
   *  a message: the composer steps aside so there is one, and comes back
   *  with its draft intact. */
  composerHidden?: boolean
  /** Why there is nowhere to write. Rendered in the composer's
   *  place when `composerDisabled` — and only there: when the empty
   *  state has already taken the composer's place, this would be a
   *  second answer under it. */
  composerDisabledReason?: string
  /** Allow attaching files via the + button, drag-drop, and paste. */
  composerAllowAttachments?: boolean | string
  /** When set, the + button opens a menu of these categories. */
  composerAttachmentOptions?: ComposerAttachmentOption[]
  composerMaxAttachments?: number
  composerMaxFileSize?: number
  /** Char cap on the draft. Counter shown when ≥80% used. */
  composerMaxLength?: number
  /** Fires when the draft starts with `/`. See Composer docs. */
  onSlashCommand?: (query: string | null) => void
  /** Min/max textarea rows before scrolling. */
  composerMinRows?: number
  composerMaxRows?: number
  /** Rendered between + and the right tray (context chips). */
  composerLeftTray?: ReactNode
  /** Rendered on the right of the tray, before mic/send. */
  composerRightTray?: ReactNode
  /** If provided, a microphone button appears before send. */
  onVoiceInput?: () => void
  isRecording?: boolean

  /** Max reading width for header / messages / composer. The scrollbar
   *  sits outside this — the scroll area itself is always full-width
   *  so the bar lands at the page edge. */
  contentMaxW?: string | number
  /** Horizontal padding inside the centered content rail. */
  contentPx?: string | number

  /** Older history: when true, a "Load older" affordance shows above
   *  the messages. Pair with `onLoadOlder`. */
  hasOlder?: boolean
  isFetchingOlder?: boolean
  onLoadOlder?: () => void

  /** Custom renderer for `tool_use` blocks. Return null to hide. */
  renderToolUse?: ToolUseRenderer
  /** Joined under a message's bubble, at its width. */
  renderMessageFooter?: MessageFooterRenderer

  /** Router link component (e.g. react-router's `Link`) for CTAs the
   *  kit renders inside a message — a failed send's "Edit budget",
   *  say. Omitted, those fall back to a plain anchor, which works but
   *  reloads the page. */
  linkAs?: ElementType

  /** Retry handler for individual failed messages. The runtime maps it
   *  by `message.id`. */
  onMessageRetry?: (messageId: string) => void

  /** Save an in-place edit of a message. When set, own live messages
   *  get an Edit action in their hover menu. Omit on read-only or
   *  agent surfaces to hide editing entirely. */
  onMessageEdit?: (messageId: string, text: string) => void
  /** Unsend a message. When set, own live messages get an Unsend action
   *  in their hover menu. */
  onMessageDelete?: (messageId: string) => void
  /** Time-limit (ms since a message's `createdAt`) after which Edit /
   *  Unsend are no longer offered. Mirrors the server's edit window so
   *  the affordance disappears rather than failing. Omit for no limit. */
  messageEditWindowMs?: number

  /** Ask the agent again about the thread's last message when it never
   *  got a reply. Set only on surfaces that have an agent to answer. */
  onRetryTurn?: (messageId: string) => void
  /** Rewrite that message's text, then ask again. */
  onEditRetry?: (messageId: string, text: string) => void

  /** Fires when the caret sits at the end of an `@<query>` token in
   *  the composer. Paired with `composerFloatingPanel` for the picker. */
  composerOnMention?: (query: string | null) => void
  /** Imperative handle for inserting a picked mention back into the
   *  draft. See `ComposerMentionApi`. */
  composerMentionApiRef?: RefObject<ComposerMentionApi | null>
  /** Renders absolutely above the composer card — used for the
   *  mention / command picker overlay. */
  composerFloatingPanel?: ReactNode
  /** localStorage key for the composer draft — forwarded to
   *  `Composer.persistDraftKey`. One key per thread. */
  composerPersistDraftKey?: string | null
  /** Chips of what the next message is about, above the box: forwarded to `Composer.context`. */
  composerContext?: ReactNode
  /** The message can go with no words, as `composerContext` holds something to send. */
  composerHasContext?: boolean
}

export interface RailProps {
  w: 'full'
  maxW: string | number
  mx: 'auto'
  px: string | number
}
