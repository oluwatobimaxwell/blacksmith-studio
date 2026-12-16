import { useContext, useMemo } from 'react'
import type { ConversationReference } from '@blacksmith/ui-kit'
import { useProjectDocFormats } from '../../queries/project-docs/use-project-doc-formats'
import { MessageDocIdContext } from '../context/message-doc-id-context'
import { isUntypedArtifactCard, withArtifactTypes } from '../utils/artifact-cards'

/** Chat cards with each artifact card that does not say its type given it, once the artifact is read: an older
 *  message's cards still show what each artifact is. Its id is read from where it opens, by the given reader or the
 *  chat's. */
export function useTypedArtifactCards(
  cards: readonly ConversationReference[],
  docIdOf?: (doc: { to?: string }) => string,
): ConversationReference[] {
  const chatDocIdOf = useContext(MessageDocIdContext)
  const idOf = docIdOf ?? chatDocIdOf
  const idOfCard = (card: ConversationReference) => idOf({ to: card.href })
  const ids = [...new Set(cards.filter(isUntypedArtifactCard).map(idOfCard))].filter(Boolean)
  const formats = useProjectDocFormats(ids)
  return useMemo(() => withArtifactTypes(cards, (card) => formats.get(idOfCard(card))), [cards, formats, idOf])
}
