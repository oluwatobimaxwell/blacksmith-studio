import type { ElementViewProps } from '../../registry/element-definition'
import { colourOf, LINE_INK } from '../shared/board-colours'
import { RichWords } from '../shared/rich-words'
import { pixelsOf } from '../shared/text-sizes'
import { WordsBox } from '../shared/words-box'
import type { ShapeElement } from './shape-element'
import { shapeLook } from './shape-look'
import { SHAPE_OUTLINES, shapeKindOf, WORDS_ROOM } from './shape-outlines'

/** A block drawn: its outline in a soft fill with a thin edge of the same hue, lifted by a faint shadow, or only an
 *  edge when hollow; its words centred in the room its kind leaves, hidden while they are being edited. */
export function ShapeView({ element, isEditing }: ElementViewProps<ShapeElement>) {
  const { x, y, w, h, kind, hollow } = element
  const colour = colourOf(element.color, element.tint)
  const outline = SHAPE_OUTLINES[shapeKindOf(kind)](w, h)
  const room = WORDS_ROOM[kind] ?? 1
  return (
    <g transform={`translate(${x},${y})`}>
      <path
        d={outline.d}
        fill={hollow ? 'transparent' : colour.fill}
        stroke={hollow ? LINE_INK : colour.edge}
        strokeWidth={hollow ? 1.5 : 1}
        filter={hollow ? undefined : 'url(#board-lift)'}
      />
      {outline.over && <path d={outline.over} fill="none" stroke={hollow ? LINE_INK : colour.edge} strokeWidth={1} />}
      {!isEditing && element.text && (
        <WordsBox
          box={{ x: (w * (1 - room)) / 2, y: (h * (1 - room)) / 2, w: w * room, h: h * room }}
          size={pixelsOf(element.size)}
          color={shapeLook(element).ink}
          align={element.textAlign}
        >
          <RichWords text={element.text} />
        </WordsBox>
      )}
    </g>
  )
}
