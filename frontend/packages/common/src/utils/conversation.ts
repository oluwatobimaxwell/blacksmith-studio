import type {
  ContentBlock,
  ConversationAttachment,
  ConversationLearningSuggestion,
  ConversationMessage,
  ConversationToolCard,
} from '@blacksmith/ui-kit'
import type { LearningSuggestion, Message, MessageAttachment } from '@blacksmith/api'
import { canvasShows, isCanvasBlock } from './canvas-block'
import { codeReadingStep } from './code-reading'
import { stripInlinedFiles } from './message-content'

export const MESSAGE_SENDER_IDS = {
  user: 'user:me',
} as const

/**
 * How long after sending a human may still edit or unsend their own DM
 * message. Mirrors the backend `MESSAGE_EDIT_WINDOW` (10 min) so the
 * hover affordance disappears in step with the server's guard rather
 * than offering an action that would 400.
 */
export const MESSAGE_EDIT_WINDOW_MS = 10 * 60 * 1000

/**
 * Stable senderId for an agent in a `Conversation`. Single source of
 * truth — every place that needs to identify an agent's messages or
 * participant key flows through this function so the slug-to-id
 * mapping never drifts.
 */
export function agentSenderId(slug: string): string {
  return `agent:${slug}`
}

/**
 * Stable senderId for a human teammate (someone other than the viewer)
 * in a shared channel. The viewer's own messages keep `user:me` so
 * they read as "you"; every other human gets their own id so their
 * bubbles render with their name and avatar.
 */
export function humanSenderId(userId: number): string {
  return `human:${userId}`
}

/** Minimal shape carried on a server message's `sender` brief; the
 *  generated `sender` is an open object. */
interface MessageSenderBrief {
  id: number
  name: string
  initials?: string | null
  avatar_url?: string | null
}

/**
 * Distinct human senders in a thread other than the viewer — used to
 * build participant entries so teammate bubbles render correctly.
 */
export function humanSendersFrom(messages: Message[], currentUserId: number | undefined): MessageSenderBrief[] {
  const seen = new Map<number, MessageSenderBrief>()
  for (const m of messages) {
    const sender = m.sender as MessageSenderBrief | null
    if (!sender) continue
    if (currentUserId != null && sender.id === currentUserId) continue
    if (!seen.has(sender.id)) seen.set(sender.id, sender)
  }
  return [...seen.values()]
}

/**
 * Resolves each Anthropic-shaped server `Message` into a `senderId` the
 * `<Conversation>` organism can look up in its participants map.
 *
 * For assistant turns we prefer the per-message `sender_agent_slug`
 * (set by the backend from `produced_by_run.agent_slug`) so multi-agent
 * channels render each turn under the agent who actually produced it.
 * The `fallbackAgentSenderId` is only used when the server didn't fill
 * the slug — old rows from before the field existed, or non-assistant
 * messages we want to attribute somewhere.
 */
export function toConversationMessages(
  messages: Message[],
  fallbackAgentSenderId: string,
  currentUserId?: number,
  /** Resolves a curriculum topic's own page. Passed in rather than
   *  imported so this stays a pure mapper: routes belong to the caller,
   *  which is a hook and has the router in scope. */
  topicHref?: (specialization: string, topicId: string) => string,
): ConversationMessage[] {
  return messages.map((m) => ({
    id: m.id,
    senderId: resolveSenderId(m, fallbackAgentSenderId, currentUserId),
    createdAt: m.created_at,
    contentBlocks: normalizeBlocks(m.content_blocks),
    // The generated `attachments` is `unknown[]`; each is a `MessageAttachment`.
    attachments: normalizeAttachments(m.attachments as MessageAttachment[]),
    learningSuggestions: normalizeLearningSuggestions(m.learning_suggestions, topicHref),
    isEdited: !!m.edited_at,
    isDeleted: !!m.is_deleted,
    toolCards: normalizeToolCards(m.tool_cards as ServerToolCards),
    source: m,
  }))
}

function resolveSenderId(m: Message, fallbackAgentSenderId: string, currentUserId?: number): string {
  if (m.role === 'assistant') {
    const slug = m.sender_agent_slug
    return slug ? agentSenderId(slug) : fallbackAgentSenderId
  }
  // Human turn. The viewer's own messages (and legacy rows with no
  // sender) read as "you"; a different teammate gets their own id so
  // their bubble renders with their name/avatar.
  const senderUser = m.sender_user
  if (senderUser == null || senderUser === currentUserId) {
    return MESSAGE_SENDER_IDS.user
  }
  return humanSenderId(senderUser)
}

export function hasUserVisibleContent(msg: ConversationMessage): boolean {
  if (msg.isPending) return true
  // An unsent message renders as a tombstone, not blank — keep it in
  // the thread even though its content blocks are empty.
  if (msg.isDeleted) return true
  if (msg.attachments && msg.attachments.length > 0) return true
  // A suggestion is content in its own right. Without this, a turn
  // whose blocks are only `thinking` + `tool_use` is filtered out and
  // takes its card with it — which is exactly how the first version
  // shipped a card nobody could see while the agent said it was there.
  if (msg.learningSuggestions && msg.learningSuggestions.length > 0) {
    return true
  }
  // A tool call with a card is what the turn did, and often all it did.
  if (msg.toolCards && Object.keys(msg.toolCards).length > 0) return true
  // A drawn view is content the same way: a turn that is only
  // `thinking` + a canvas call has the view as its whole point, and
  // filtering it out took the card with it while the agent said it
  // was on screen.
  return msg.contentBlocks.some(
    (b) =>
      (b.type === 'text' && b.text.trim().length > 0) ||
      (isCanvasBlock(b) && canvasShows(b) !== 'nothing') ||
      // Reading the code shows as it goes, so a long look is not a silent wait.
      codeReadingStep(b) !== null,
  )
}

function normalizeLearningSuggestions(
  raw: readonly LearningSuggestion[] | undefined,
  topicHref?: (specialization: string, topicId: string) => string,
): ConversationLearningSuggestion[] | undefined {
  if (!raw || raw.length === 0) return undefined
  return raw.map((s) => ({
    id: s.id,
    label: s.label,
    reason: s.reason,
    resources: s.resources ?? [],
    // Only a curriculum concept has a page of its own; everything
    // else lives entirely in the resource links.
    topicHref: s.topic_id && s.specialization && topicHref ? topicHref(s.specialization, s.topic_id) : undefined,
  }))
}

/** A tool call's card. The generated `tool_cards` is `unknown`, so its
 *  shape is narrowed here. */
export interface ServerToolCard {
  tool: string
  ok: boolean
  message?: string
  tasks?: { id: string; sprint_id: string; code: string; title: string }[]
  [field: string]: unknown
}

/** A message's cards, keyed by tool call id. */
export type ServerToolCards = Record<string, ServerToolCard> | null | undefined

export function normalizeToolCards(raw: ServerToolCards): Record<string, ConversationToolCard> | undefined {
  if (!raw || Object.keys(raw).length === 0) return undefined
  return Object.fromEntries(
    Object.entries(raw).map(([id, { tool, ok, message, tasks, ...data }]) => [
      id,
      {
        tool,
        ok,
        message,
        tasks: tasks?.map((task) => ({
          id: task.id,
          sprintId: task.sprint_id,
          code: task.code,
          title: task.title,
        })),
        data,
      },
    ]),
  )
}

function normalizeAttachments(raw: MessageAttachment[] | undefined): ConversationAttachment[] | undefined {
  if (!raw || raw.length === 0) return undefined
  return raw.map((a) => ({
    id: a.id,
    name: a.original_name,
    contentType: a.content_type,
    size: a.size,
    url: a.url,
  }))
}

function normalizeBlocks(raw: unknown): ContentBlock[] {
  if (!Array.isArray(raw)) return []
  const out: ContentBlock[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const block = item as Record<string, unknown>
    if (block.type === 'text' && typeof block.text === 'string') {
      const text = stripInlinedFiles(block.text)
      if (text) out.push({ type: 'text', text })
    } else if (
      block.type === 'tool_use' &&
      typeof block.id === 'string' &&
      typeof block.name === 'string' &&
      typeof block.input === 'object' &&
      block.input !== null
    ) {
      out.push({
        type: 'tool_use',
        id: block.id,
        name: block.name,
        input: block.input as Record<string, unknown>,
      })
    } else if (block.type === 'tool_result' && typeof block.tool_use_id === 'string') {
      const content = typeof block.content === 'string' ? block.content : JSON.stringify(block.content)
      out.push({
        type: 'tool_result',
        tool_use_id: block.tool_use_id,
        content,
        is_error: !!block.is_error,
      })
    }
  }
  return out
}
