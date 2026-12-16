import { ARTIFACT_WORDS, docReference, useTypedArtifactCards, type MessageDoc } from '@blacksmith/common/docs-screen'
import { artifactIdOf } from '../../artifacts/utils/artifact-key'
import { useOpenArtifact } from '../../composer/hooks/use-open-artifact'

/** The artifacts a message handed on, as cards naming each one's type, each opening in the Artifacts tab. */
export function useSentArtifacts(docs: readonly MessageDoc[]) {
  const openArtifact = useOpenArtifact()
  const cards = useTypedArtifactCards(
    docs.map((doc, index) => docReference(doc, index, ARTIFACT_WORDS.Document)),
    artifactIdOf,
  )
  return cards.map((card, index) => ({ ...card, onOpen: () => openArtifact(docs[index]!) }))
}
