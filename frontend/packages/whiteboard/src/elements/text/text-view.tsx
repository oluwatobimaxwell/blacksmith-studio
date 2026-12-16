import type { ElementViewProps } from '../../registry/element-definition'
import { PAGE_INK } from '../shared/board-colours'
import { RichWords } from '../shared/rich-words'
import { pixelsOf } from '../shared/text-sizes'
import { WordsBox } from '../shared/words-box'
import type { TextElement } from './text-element'
import { textBox } from './text-box'

/** Words on the board in the page's ink, from the top left of their box; hidden while they are being edited. */
export function TextView({ element, isEditing }: ElementViewProps<TextElement>) {
  if (isEditing) return null
  return (
    <WordsBox
      box={textBox(element)}
      size={pixelsOf(element.size)}
      color={PAGE_INK}
      align={element.textAlign ?? 'left'}
      middle={false}
      inset={0}
    >
      <RichWords text={element.text} />
    </WordsBox>
  )
}
