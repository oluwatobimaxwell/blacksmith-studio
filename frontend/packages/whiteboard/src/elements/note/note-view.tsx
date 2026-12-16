import type { ElementViewProps } from '../../registry/element-definition'
import { RichWords } from '../shared/rich-words'
import { pixelsOf } from '../shared/text-sizes'
import { WordsBox } from '../shared/words-box'
import type { NoteElement } from './note-element'
import { noteColour } from './note-look'
import { NOTE_INSET } from './note-sizes'

/** A card in its colour, lifted off the board by a soft layered shadow, its words from the top left; hidden while
 *  they are being edited. */
export function NoteView({ element, isEditing }: ElementViewProps<NoteElement>) {
  const { x, y, w, h } = element
  const colour = noteColour(element)
  return (
    <g transform={`translate(${x},${y})`}>
      <rect
        width={w}
        height={h}
        rx={6}
        fill={colour.fill}
        stroke={colour.edge}
        strokeWidth={1}
        filter="url(#note-lift)"
      />
      {!isEditing && element.text && (
        <WordsBox
          box={{ x: 0, y: 0, w, h }}
          size={pixelsOf(element.size)}
          color={colour.ink}
          align={element.textAlign ?? 'left'}
          middle={false}
          inset={NOTE_INSET}
        >
          <RichWords text={element.text} />
        </WordsBox>
      )}
    </g>
  )
}
