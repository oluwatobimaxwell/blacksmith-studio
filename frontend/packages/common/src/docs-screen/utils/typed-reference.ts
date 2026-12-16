import type { ConversationReference } from '@blacksmith/ui-kit'
import { artifactMark } from './artifact-mark'

/** An artifact's card in a chat, wearing its type's glyph, colour and name. */
export function typedReference(reference: ConversationReference, format: string): ConversationReference {
  const { icon, color, label } = artifactMark(format)
  return { ...reference, mark: { icon, color }, detail: label }
}
