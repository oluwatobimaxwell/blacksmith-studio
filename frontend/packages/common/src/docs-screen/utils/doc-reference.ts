import type { ConversationReference } from '@blacksmith/ui-kit'
import type { MessageDoc } from './docs-message'
import { typedReference } from './typed-reference'

/** A doc a message is about, as the card it shows as above its words: with its type's glyph, colour and name once its
 *  type is known; until then a written one is called `word` under its title. */
export function docReference(doc: MessageDoc, index: number, word = 'Doc'): ConversationReference {
  const reference: ConversationReference = {
    id: `${index}:${doc.path ?? doc.title}`,
    title: doc.title,
    detail: doc.path ?? word,
    kind: doc.path ? 'code' : 'doc',
    href: doc.to,
  }
  return doc.format && !doc.path ? typedReference(reference, doc.format) : reference
}
