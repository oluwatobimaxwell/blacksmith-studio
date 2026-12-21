import { PICKED_ELEMENT_LEAD } from './picked-element-line'

/** An element a message asked a change of, as read back from its line. */
export interface SentElement {
  selector: string
  /** What it says, if anything. */
  text: string
  /** Its size, as "1232×131 px". */
  size: string
}

/** The element a message asks a change of, as `pickedElementLine` wrote it, and the words around it; a message about
 *  no element comes back as it was. */
export function pickedElementInMessage(text: string): { element: SentElement | null; text: string } {
  const lines = text.split('\n')
  const at = lines.findIndex((line) => line.startsWith(PICKED_ELEMENT_LEAD))
  if (at === -1) return { element: null, text }
  const parts = (lines[at] ?? '').slice(PICKED_ELEMENT_LEAD.length).split(' · ')
  const size = parts.at(-1)?.endsWith(' px') ? (parts.pop() ?? '') : ''
  const [selector = '', ...said] = parts
  const element = { selector, text: said.join(' · ').replace(/^“|”$/g, ''), size }
  const rest = [...lines.slice(0, at), ...lines.slice(at + 1)].join('\n').trim()
  return { element, text: rest }
}
