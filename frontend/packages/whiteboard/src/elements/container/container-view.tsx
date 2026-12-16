import type { ElementViewProps } from '../../registry/element-definition'
import { RichWords } from '../shared/rich-words'
import { WordsBox } from '../shared/words-box'
import type { ContainerElement } from './container-element'
import { containerColour, containerLook } from './container-look'
import { titleBox } from './container-parts'
import { CONTAINER_TITLE_INSET } from './container-sizes'

/** A faint area in its colour with a thin edge, and its title along the top in the colour's ink; the title hidden
 *  while it is typed. */
export function ContainerView({ element, isEditing }: ElementViewProps<ContainerElement>) {
  const { x, y, w, h } = element
  const colour = containerColour(element)
  const look = containerLook(element)
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={18}
        fill={colour.fill}
        fillOpacity={0.4}
        stroke={colour.edge}
        strokeWidth={1}
      />
      {!isEditing && element.title && (
        <WordsBox box={titleBox(element)} size={look.size!} color={look.ink} align="left" inset={CONTAINER_TITLE_INSET}>
          <RichWords text={`**${element.title}**`} />
        </WordsBox>
      )}
    </g>
  )
}
