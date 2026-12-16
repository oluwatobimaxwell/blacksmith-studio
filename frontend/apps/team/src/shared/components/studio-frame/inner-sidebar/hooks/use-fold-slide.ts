import { useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion } from '@blacksmith/common/task-hero'
import { FOLD_EASING, FOLD_MS, INNER_SIDEBAR_WIDTH } from '../../utils/inner-sidebar-fold'

interface Args {
  isCollapsed: boolean
  /** The sidebar column has a sidebar in it: a page with nothing to show has none, and nothing beside it moves. */
  hasSidebar: boolean
  /** The frame's sidebar column, not drawn on a phone. */
  column: RefObject<HTMLElement | null>
  /** The frame, kept from drawing over what is beside it while what moves is out of place. */
  frame: RefObject<HTMLElement | null>
  /** What sits beside the sidebar and moves with it: the bar and the page. */
  moved: RefObject<HTMLElement | null>[]
}

/**
 * The bar and the page sliding with the sidebar as it folds away or opens. The sidebar's column takes its new width at
 * once, in one layout, and what is beside it starts where it was and slides to its new place, moved by the compositor
 * alone: nothing is laid out again while it moves. Nothing moves for someone who asked for less motion, on a page with
 * no sidebar, or on a phone, where there is none.
 */
export function useFoldSlide({ isCollapsed, hasSidebar, column, frame, moved }: Args) {
  const previous = useRef(isCollapsed)
  useLayoutEffect(() => {
    if (previous.current === isCollapsed) return
    previous.current = isCollapsed
    const element = frame.current
    if (!element || !hasSidebar || !column.current || getComputedStyle(column.current).display === 'none') return
    if (prefersReducedMotion()) return
    const from = `translateX(${isCollapsed ? INNER_SIDEBAR_WIDTH : -INNER_SIDEBAR_WIDTH}px)`
    element.style.overflow = 'clip'
    const slides = moved.flatMap(({ current }) =>
      current
        ? [current.animate([{ transform: from }, { transform: 'none' }], { duration: FOLD_MS, easing: FOLD_EASING })]
        : [],
    )
    Promise.allSettled(slides.map((slide) => slide.finished)).then(() => {
      element.style.overflow = ''
    })
  }, [isCollapsed, hasSidebar, column, frame, moved])
}
