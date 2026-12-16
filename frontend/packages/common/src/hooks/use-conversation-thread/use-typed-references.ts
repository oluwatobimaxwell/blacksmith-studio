import { useMemo } from 'react'
import type { ConversationMessage } from '@blacksmith/ui-kit'
import { useTypedArtifactCards } from '../../docs-screen/hooks/use-typed-artifact-cards'

/** The messages with each artifact card that does not say its type given it, once the artifact is read. */
export function useTypedReferences(messages: readonly ConversationMessage[]): ConversationMessage[] {
  const cards = useMemo(() => messages.flatMap((message) => message.references ?? []), [messages])
  const typed = useTypedArtifactCards(cards)
  return useMemo(() => {
    let at = 0
    return messages.map((message) => {
      const count = message.references?.length ?? 0
      const references = typed.slice(at, at + count)
      at += count
      return count && references.some((card, index) => card !== message.references?.[index])
        ? { ...message, references }
        : message
    })
  }, [messages, typed])
}
