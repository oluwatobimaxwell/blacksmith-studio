import type { PointerEvent } from 'react'
import type { Point } from '../../../model/geometry'
import { fromMap, type MapFrame } from './map-frame'

/** The board point under the pointer on the map. */
export function boardPointAt(event: PointerEvent<Element>, frame: MapFrame): Point {
  const box = event.currentTarget.getBoundingClientRect()
  return fromMap(frame, { x: event.clientX - box.left, y: event.clientY - box.top })
}
