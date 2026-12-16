import type { BoardElement } from '../model/board-element'
import { definitionOf } from '../registry/element-registry'

/** The longest a label runs. */
const LONGEST = 120

/** The words an element is known by: its own, every part of them for a type whose words come in parts, or else what
 *  it is. */
export function elementLabel(element: BoardElement): string {
  const definition = definitionOf(element.type)
  const words = definition?.words
  const texts: string[] = []
  if (words?.parts) {
    for (let part: string | null = words.parts.first(element); part; part = words.parts.next(element, part, false))
      texts.push(words.get(element, part))
  } else if (words) texts.push(words.get(element))
  const label = texts
    .map((text) => text.trim())
    .filter(Boolean)
    .join(' · ')
  return (label.length > LONGEST ? `${label.slice(0, LONGEST - 1)}…` : label) || definition?.label || 'An element'
}
