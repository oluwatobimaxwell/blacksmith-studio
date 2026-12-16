import type { Point, Rect } from '../model/geometry'

/** Which part of the board is in view: the board point at the screen's top left, and the zoom. */
export interface Viewport {
  x: number
  y: number
  zoom: number
}

const ZOOM = { min: 0.1, max: 4 }

/** A point on the screen, from the canvas's top left, as a point on the board. */
export const toBoard = (view: Viewport, screen: Point): Point => ({
  x: view.x + screen.x / view.zoom,
  y: view.y + screen.y / view.zoom,
})

/** A point on the board as a point on the screen. */
export const toScreen = (view: Viewport, board: Point): Point => ({
  x: (board.x - view.x) * view.zoom,
  y: (board.y - view.y) * view.zoom,
})

/** The view zoomed by `factor`, keeping the board point under `screen` where it is. */
export function zoomedAt(view: Viewport, screen: Point, factor: number): Viewport {
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, view.zoom * factor))
  const at = toBoard(view, screen)
  return { zoom, x: at.x - screen.x / zoom, y: at.y - screen.y / zoom }
}

/** The view moved by a distance on the screen. */
export const panned = (view: Viewport, dx: number, dy: number): Viewport => ({
  ...view,
  x: view.x - dx / view.zoom,
  y: view.y - dy / view.zoom,
})

/** The part of the board a canvas of a size shows. */
export const shownArea = (view: Viewport, width: number, height: number): Rect => ({
  x: view.x,
  y: view.y,
  w: width / view.zoom,
  h: height / view.zoom,
})

/** The view that shows a whole area on a canvas of a size, with room round it, zoomed no further in than 1. */
export function fittedView(area: Rect, width: number, height: number, room = 80): Viewport {
  const zoom = Math.max(ZOOM.min, Math.min(1, (width - 2 * room) / area.w, (height - 2 * room) / area.h))
  return { zoom, x: area.x + area.w / 2 - width / 2 / zoom, y: area.y + area.h / 2 - height / 2 / zoom }
}

/** A view part of the way from one to another, `t` from 0 to 1. */
export const between = (from: Viewport, to: Viewport, t: number): Viewport => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
  zoom: from.zoom + (to.zoom - from.zoom) * t,
})
