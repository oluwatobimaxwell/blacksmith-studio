import type { ConversationReference } from '@blacksmith/ui-kit'
import { typedReference } from './typed-reference'

/** Whether a chat card is an artifact's that does not yet say its type: from a message written before messages named
 *  it. */
export const isUntypedArtifactCard = (card: ConversationReference) =>
  card.kind === 'doc' && !card.mark && Boolean(card.href)

/** The cards, each untyped artifact card wearing its type once that is known. */
export function withArtifactTypes(
  cards: readonly ConversationReference[],
  formatOf: (card: ConversationReference) => string | undefined,
): ConversationReference[] {
  return cards.map((card) => {
    const format = isUntypedArtifactCard(card) ? formatOf(card) : undefined
    return format ? typedReference(card, format) : card
  })
}
