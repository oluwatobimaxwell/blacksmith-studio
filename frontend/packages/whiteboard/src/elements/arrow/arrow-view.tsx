import type { ElementViewProps } from '../../registry/element-definition'
import type { CSSProperties } from 'react'
import { HAIRLINE, PAGE_GROUND } from '../shared/board-colours'
import { RichWords } from '../shared/rich-words'
import { WordsBox } from '../shared/words-box'
import type { ArrowElement } from './arrow-element'
import { ArrowHeadPath } from './arrow-head-path'
import { arrowStroke } from './arrow-stroke'
import { ARROW_LABEL_LOOK, arrowLabelBox } from './arrow-label-box'
import { roundedRoute } from './rounded-route'
import { routeMiddle } from './route-points'
import { useArrowPath } from './use-arrow-path'

/** How round an arrow's bends are. */
const BEND = 10

/** A line through its route in its colour, weight and pattern, rounded at each bend, flowing when it is animated, its
 *  head at the end, and its label in a small pill halfway along; the label hidden while it is being edited. A wide
 *  clear line under it makes it easy to point at. */
export function ArrowView({ element, isEditing }: ElementViewProps<ArrowElement>) {
  const path = useArrowPath(element)
  const d = roundedRoute(path, element.route === 'curved' ? 0 : BEND)
  const stroke = arrowStroke(element)
  const label = element.label && !isEditing ? arrowLabelBox(element.label, routeMiddle(path)) : null
  return (
    <g>
      <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
      <path
        d={d}
        fill="none"
        stroke={stroke.color}
        strokeWidth={stroke.width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={stroke.dasharray}
        className={stroke.flow ? 'wb-flow' : undefined}
        style={stroke.flow ? ({ '--wb-flow': stroke.flow } as CSSProperties) : undefined}
      />
      <ArrowHeadPath
        head={element.head ?? 'arrow'}
        tip={path.at(-1)!}
        from={path.at(-2) ?? path[0]!}
        color={stroke.color}
        width={stroke.width}
      />
      {label && (
        <>
          <rect
            {...{ x: label.x, y: label.y, width: label.w, height: label.h }}
            rx={label.h / 2}
            fill={PAGE_GROUND}
            stroke={HAIRLINE}
          />
          <WordsBox box={label} size={ARROW_LABEL_LOOK.size!} color={ARROW_LABEL_LOOK.ink} inset={3}>
            <RichWords text={element.label!} />
          </WordsBox>
        </>
      )}
    </g>
  )
}
