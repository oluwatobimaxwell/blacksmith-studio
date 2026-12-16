import type { ConversationMessage } from '@blacksmith/ui-kit'
import { markLatest } from '../fold-timeline'
import type { TimelineItem, TurnBlock, TurnItem } from '../timeline-types'
import { withStep, withTyping } from '../turn-blocks'
import { plainSaidStep, plainToolStep } from './plain-chat-steps'
import { isOutgoing, outgoingPlainMessage } from './outgoing-plain-message'
import { sentPlainMessage } from './sent-plain-message'
import { toolAnswers } from './tool-answers'

interface Options {
  /** Whether a person said the message, rather than the agent. */
  isPerson: (message: ConversationMessage) => boolean
  /** Whether a tool's calls are drawn as their own card, rather than as a step of the agent's work. */
  isCard: (tool: string) => boolean
}

/** A turn of the agent's opening with its first message, settled and with nothing in it yet. */
function openTurn(message: ConversationMessage): TurnItem {
  return {
    type: 'turn',
    // Its first message names it: earlier ones loaded above leave its id, and the reader's place, as they were.
    id: `turn:${message.id}`,
    sourceId: message.id,
    speaker: 'teammate',
    status: 'idle',
    isLive: false,
    at: message.createdAt,
    blocks: [],
    isLatest: true,
  }
}

/** The blocks with what an artifact call answered on its card, carried by the chat itself: null until it has. */
function withAnswer(blocks: TurnBlock[], ref: string, answers: ReadonlyMap<string, string>): TurnBlock[] {
  return blocks.map((block) =>
    block.type === 'artifact' && block.ref === ref ? { ...block, answer: answers.get(ref) ?? null } : block,
  )
}

/** The blocks with one more of the agent's messages on the end: its words as prose (still being written while the
 *  message is pending), its tool calls as steps of its work, or as their own cards. */
function withMessage(
  blocks: readonly TurnBlock[],
  turnId: string,
  message: ConversationMessage,
  isCard: Options['isCard'],
  answers: ReadonlyMap<string, string>,
): TurnBlock[] {
  let out = [...blocks]
  message.contentBlocks.forEach((block, index) => {
    const seq = out.length + index
    if (block.type === 'text' && block.text.trim()) {
      out = message.isPending
        ? withTyping(out, `${turnId}:${seq}`, block.text)
        : withStep(out, turnId, plainSaidStep(block.text, seq, message.createdAt))
    } else if (block.type === 'tool_use' && isCard(block.name)) {
      out.push({ type: 'card', id: `${turnId}:${block.id}`, call: block, message })
    } else if (block.type === 'tool_use') {
      out = withAnswer(withStep(out, turnId, plainToolStep(block, seq, message.createdAt)), block.id, answers)
    }
  })
  return out
}

/**
 * A plain chat's messages as the turns and messages a code chat draws: each thing a person said as a sent message,
 * and the agent's messages between them run together into one turn. A message the agent is still writing makes its
 * turn a reply under way; tool results come back on the calls' own messages, so the person's messages that carry only
 * results are left out.
 */
export function plainChatTimeline(
  messages: readonly ConversationMessage[],
  { isPerson, isCard }: Options,
): TimelineItem[] {
  const answers = toolAnswers(messages)
  const items: TimelineItem[] = []
  let open = -1
  for (const message of messages) {
    if (isPerson(message)) {
      if (message.contentBlocks.every((block) => block.type === 'tool_result')) continue
      open = -1
      items.push(
        isOutgoing(message)
          ? { type: 'pending', id: `pending:${message.id}`, pending: outgoingPlainMessage(message) }
          : { type: 'message', id: `message:${message.id}`, message: sentPlainMessage(message), isWaiting: false },
      )
      continue
    }
    const current = items[open]
    const turn = current?.type === 'turn' ? current : openTurn(message)
    if (turn !== current) {
      items.push(turn)
      open = items.length - 1
    }
    items[open] = {
      ...turn,
      status: message.isPending ? 'replying' : turn.status,
      blocks: withMessage(turn.blocks, turn.sourceId, message, isCard, answers),
    }
  }
  return markLatest(items)
}
