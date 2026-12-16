import type { PickedElement } from '@blacksmith/snip-agent/protocol'
import { noteElementLabel } from '@/features/studio/design/utils/note-element'

/** What a comment on a picked element quotes: its words, else the element in a few words. */
export function pickedQuote(element: PickedElement): string {
  return element.text || noteElementLabel(element)
}
