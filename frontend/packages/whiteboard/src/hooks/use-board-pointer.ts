import {
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import { elementAt } from '../selection/hit-test'
import { hoverTarget } from '../selection/hover-target'
import { definitionOf } from '../registry/element-registry'
import { useBoardApi } from '../store/board-store-context'
import { toolFor } from '../tools/tool-for'
import type { PointerInput, ToolGesture } from '../tools/tool'
import { toBoard } from '../canvas/viewport'

/** Dots stay shown this far outside their element, on the screen. */
const HOVER_REACH = 10

/** The board's pointer: a press starts the tool in hand (the middle button always moves the view), moves follow
 *  the gesture until the pointer lifts, and a double click opens an element's words. */
export function useBoardPointer(surface: RefObject<SVGSVGElement | null>) {
  const store = useBoardApi()
  const gesture = useRef<ToolGesture | null>(null)

  const inputOf = (event: { clientX: number; clientY: number; shiftKey: boolean }): PointerInput => {
    const rect = surface.current!.getBoundingClientRect()
    const screen = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    return { screen, point: toBoard(store.getState().view, screen), shift: event.shiftKey }
  }

  return {
    onPointerDown: (event: ReactPointerEvent<SVGSVGElement>) => {
      if (event.button === 2) return
      event.currentTarget.setPointerCapture(event.pointerId)
      const tool = toolFor(event.button === 1 ? 'hand' : store.getState().tool)
      gesture.current = tool.start(store, inputOf(event))
    },
    onPointerMove: (event: ReactPointerEvent<SVGSVGElement>) => {
      const input = inputOf(event)
      const state = store.getState()
      if (state.tool === 'select' || state.tool === 'make:arrow' || gesture.current)
        state.setHovered(hoverTarget(state.board, input.point, state.hovered, HOVER_REACH / state.view.zoom))
      gesture.current?.move(input)
    },
    onPointerLeave: () => store.getState().setHovered(null),
    onPointerUp: (event: ReactPointerEvent<SVGSVGElement>) => {
      gesture.current?.end(inputOf(event))
      gesture.current = null
    },
    onDoubleClick: (event: ReactMouseEvent<SVGSVGElement>) => {
      const state = store.getState()
      const { point } = inputOf(event)
      const id = elementAt(state.board, point)
      const element = id ? state.board.elements[id] : undefined
      const words = element && definitionOf(element.type)?.words
      if (!element || element.locked || !words) return
      state.select([element.id])
      state.startEditing(element.id, words.parts?.at(element, point, state.board))
    },
  }
}
