import type { ConversationToolCard } from '@blacksmith/ui-kit'
import type { DocumentWrite } from '../types'

/** A write as its card came back: the tool, and what it wrote. */
export function writeFromCard<W extends DocumentWrite>(card: ConversationToolCard): W {
  return { ...card.data, tool: card.tool } as unknown as W
}
