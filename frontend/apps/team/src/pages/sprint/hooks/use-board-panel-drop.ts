import { useEffect, useRef, useState, type RefObject } from 'react'
import { closestCorners, type CollisionDetection, type DragEndEvent } from '@dnd-kit/core'
import type { Task } from '@blacksmith/api'
import { useOpenStudioPanel, useStudioPanelTaskTarget } from '@/features/studio-panel'
import { isOverPanelOutside, isPointOutside, type Point } from '../utils'

/**
 * A board card dragged out of the board onto the studio panel, or a studio chat's composer, as a list row is. Inside the board, dragging is the
 * board's alone: the panel stays as it is. Once the pointer leaves the board, the board stops aiming the card at a lane
 * and scrolling under it, the panel comes out, and it shows it is over it while the pointer is; let go there, the panel
 * takes the ticket and the card goes into it rather than back to its lane. Where the pointer is comes from the browser,
 * not the drag's distance, which the board's own scrolling adds to. Nothing where the page has no panel, or the person
 * may not start work from it.
 */
export function useBoardPanelDrop(board: RefObject<HTMLElement | null>, tasks: Task[]) {
  const target = useStudioPanelTaskTarget()
  const openPanel = useOpenStudioPanel()
  const [isOutside, setOutside] = useState(false)
  const [isOverPanel, setOverPanel] = useState(false)
  const pointer = useRef<Point | null>(null)
  const hasLeft = useRef(false)

  useEffect(() => {
    if (!target) return
    const follow = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY }
    }
    window.addEventListener('pointermove', follow)
    return () => window.removeEventListener('pointermove', follow)
  }, [target])

  const show = (outside: boolean, over: boolean) => {
    setOutside(outside)
    setOverPanel(over)
    target?.hover(over)
  }
  return {
    isOutside,
    isOverPanel,
    /** The board's own aim, but none once the pointer is outside the board. */
    collisionDetection: ((args) =>
      target && isPointOutside(board.current, args.pointerCoordinates)
        ? []
        : closestCorners(args)) as CollisionDetection,
    move: () => {
      if (!target) return
      const outside = isPointOutside(board.current, pointer.current)
      if (outside && !hasLeft.current && openPanel) setTimeout(openPanel)
      hasLeft.current ||= outside
      show(outside, isOverPanelOutside(board.current, pointer.current))
    },
    cancel: () => {
      hasLeft.current = false
      show(false, false)
    },
    /** Whether the card was let go on the panel, which took it. Taken, `isOverPanel` stays on until the next drag, so
     *  the card ends in the panel rather than flying back to its lane: the board reads it as the drag ends. */
    end: (event: DragEndEvent): boolean => {
      hasLeft.current = false
      const task = tasks.find((each) => each.id === String(event.active.id))
      const taken = target !== null && task !== undefined && isOverPanelOutside(board.current, pointer.current)
      if (!taken) {
        show(false, false)
        return false
      }
      setOutside(false)
      target.take({ id: task.id, code: task.code ?? '', title: task.title })
      return true
    },
  }
}
