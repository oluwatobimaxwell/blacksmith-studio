import { useMemo } from 'react'
import type { ConversationMessage } from '../../types'
import { messagePlacements, type MessagePlacement } from '../utils/message-placement'

export interface PlacedMessage {
  message: ConversationMessage
  placement: MessagePlacement
}

/** Each message with its place in its sender's run and its day, so the
 *  list can stack runs tightly and mark where a day begins. */
export function useMessageGrouping(messages: ConversationMessage[]): PlacedMessage[] {
  return useMemo(() => {
    const placements = messagePlacements(messages)
    return messages.map((message, i) => ({ message, placement: placements[i]! }))
  }, [messages])
}
