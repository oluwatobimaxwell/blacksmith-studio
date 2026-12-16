import { useMemo } from 'react'
import type { ConversationToolCard } from '@blacksmith/ui-kit'
import { useMessages } from '../../queries/ai'
import { normalizeToolCards, type ServerToolCards } from '../../utils/conversation'
import { isCardTool, type CardTool } from '../utils'

export interface ToolCall {
  tool: CardTool
  /** Absent until the call has finished. */
  card: ConversationToolCard | undefined
}

interface ServerBlock {
  type?: string
  id?: string
  name?: string
}

/** One tool call in a thread, by its id, read from the messages the
 *  thread already holds: the websocket keeps them current. */
export function useToolCall(conversationId: string | undefined, callId: string | null): ToolCall | null {
  const { messages } = useMessages(callId ? conversationId : undefined)
  return useMemo(() => {
    if (!callId) return null
    for (const message of messages) {
      const blocks = (message.content_blocks ?? []) as ServerBlock[]
      const block = blocks.find((b) => b?.type === 'tool_use' && b.id === callId)
      if (block?.name && isCardTool(block.name)) {
        return { tool: block.name, card: normalizeToolCards(message.tool_cards as ServerToolCards)?.[callId] }
      }
    }
    return null
  }, [messages, callId])
}
