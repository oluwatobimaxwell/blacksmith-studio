import type { ReactNode, RefObject } from 'react'
import type { ComposerMentionApi, Participant, ToolUseRenderer } from '@blacksmith/ui-kit'
import type { Agent } from '@blacksmith/api'
import type { UseConversationThreadResult } from '../hooks'
import type { FindOrCreateConversationConfig } from '../queries/ai'

export interface ConversationScreenProps {
  // ── data source — provide one ──────────────────────────────────────
  /** Resolved conversation id. Skips find-or-create. */
  conversationId?: string
  /** Configure find-or-create instead of resolving the id externally. */
  findOrCreate?: FindOrCreateConversationConfig
  /** Fires once the conversation id has been resolved (either passed
   *  in or returned by find-or-create), and again whenever it
   *  changes. Surfaces use it to mark-read, hydrate analytics, etc. */
  onConversationReady?: (conversationId: string) => void

  // ── people ─────────────────────────────────────────────────────────
  /**
   * Agents participating in this conversation. The user is added
   * automatically from `useAuth()`. Pass the loaded `Agent` records
   * (from `useAgent` / `useAgents`) — the component builds the
   * participants map and avatar labels internally.
   */
  agents?: Agent[]

  // ── chrome ─────────────────────────────────────────────────────────
  brand?: ReactNode
  title?: ReactNode
  eyebrow?: ReactNode
  actions?: ReactNode
  onClose?: () => void
  /**
   * Skip the screen's own toolbar because the surface around it
   * already renders one — `Page`'s detail panel, for instance, puts a
   * header and a close button above whatever it is given. Without
   * this the panel gets two bars and two ways to close it, and the
   * conversation's own bar defaults to the product lockup, which is
   * the last thing a panel inside the product needs.
   */
  hideChrome?: boolean
  /** Rendered between the chrome and the thread, inside the screen, so
   *  it can read the screen through `useConversationScreenContext`: a
   *  row of one-click asks that send into this thread, for instance. */
  aboveThread?: ReactNode

  /** Send this once the thread is ready, without the URL being
   *  involved. An `ask` search param does the same thing and is the
   *  usual route — see `useAskParam`. This wins if both are present. */
  autoSendOnReady?: string

  /** Called once when a message arrives in the URL, before it is sent.
   *  For a surface that has to mint its thread first — learning writes
   *  a `TutoringSession` against a billable project, so it opens its
   *  own rather than handing `findOrCreate` a slug. */
  onAutoStart?: () => void

  // ── composer ───────────────────────────────────────────────────────
  composerPlaceholder?: string
  composerDisabled?: boolean
  /** Hide the composer only while the thread has no messages — for a
   *  thread whose empty state carries its own call to action. Forwarded
   *  to the kit, which is where emptiness is already decided; a caller
   *  can only guess from "was it just created", which is wrong for a
   *  thread that was opened before and never started. */
  hideComposerWhenEmpty?: boolean
  composerDisabledReason?: string
  composerMaxLength?: number
  composerMinRows?: number
  composerMaxRows?: number
  /** Rendered between the `+` button and the right tray. Surfaces use
   *  it for context chips like the @-target picker. */
  composerLeftTray?: ReactNode
  /** Rendered on the right of the action tray, before the send button. */
  composerRightTray?: ReactNode
  /** Renders absolutely above the composer card — for mention pickers
   *  and similar floating overlays driven by composer state. */
  composerFloatingPanel?: ReactNode
  /** Caret-anchored mention notifier. Fires `(query)` while typing
   *  `@<query>` and `(null)` when the caret leaves the token. */
  composerOnMention?: (query: string | null) => void
  /** Imperative handle the parent can use to insert a picked mention
   *  back into the draft (replaces the active `@<query>`). */
  composerMentionApiRef?: RefObject<ComposerMentionApi | null>
  /** What waits above the box to go with the next message, such as a doc dropped on the chat. */
  composerAttached?: ComposerAttached
  // ── status / errors ────────────────────────────────────────────────
  isLoading?: boolean
  errorMessage?: string | null

  // ── empty state ────────────────────────────────────────────────────
  emptyStateTitle?: ReactNode
  emptyStateDescription?: ReactNode
  emptyState?: ReactNode

  // ── message rendering ──────────────────────────────────────────────
  renderToolUse?: ToolUseRenderer
  onMessageRetry?: (messageId: string) => void
  /** Opt in to per-message Edit / Unsend on the current user's own
   *  messages. Only meaningful for human-to-human DMs (there's no LLM
   *  turn to reconcile); leave off for agent conversations and
   *  channels. */
  allowMessageManagement?: boolean

  // ── detail panel ───────────────────────────────────────────────────
  detail?: ReactNode
  isDetailOpen?: boolean
  onDetailClose?: () => void
  detailHeader?: ReactNode
  /** Float the panel's chrome over its content instead of stacking a
   *  bar above it. For a panel that opens on a full-bleed image — the
   *  agent hero — where a bar on top crops the portrait and leaves a
   *  strip of empty toolbar above it. The close button keeps its own
   *  stacking context so it stays clickable over the image. */
  detailHeaderOverlay?: boolean
  detailWidth?: string | number | Record<string, string | number>
  /** localStorage key for the user-resized detail panel width. */
  persistDetailWidthKey?: string
}

/** Something waiting above the composer to go with the next message: its chips, and how the message takes it. */
export interface ComposerAttached {
  chips: ReactNode
  /** Something waits, so the message can go with no words. */
  hasAny: boolean
  /** The message sent: the words written, with what waits folded in. */
  toMessage: (text: string) => string
  /** Takes it all off, once sent. */
  clear: () => void
}

export interface ConversationScreenState {
  conversationId: string | null
  isBootstrapping: boolean
  participants: Record<string, Participant>
  thread: UseConversationThreadResult
  send: (text: string) => Promise<void>
  errorMessage: string | null
  isLoading: boolean
}
