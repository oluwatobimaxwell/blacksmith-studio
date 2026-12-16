import type { ElementViewProps } from '../../registry/element-definition'
import { STROKE_WIDTH, type StrokeElement } from './stroke-element'
import { lineInk } from '../shared/line-ink'
import { strokePath } from './stroke-path'
import { strokePoints } from './stroke-points'

/** A pen line, round at its ends and bends. */
export function StrokeView({ element }: ElementViewProps<StrokeElement>) {
  return (
    <path
      d={strokePath(strokePoints(element))}
      fill="none"
      stroke={lineInk(element.color)}
      strokeWidth={element.width ?? STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}
