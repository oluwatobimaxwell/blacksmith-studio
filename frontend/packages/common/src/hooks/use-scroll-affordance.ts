import { useCallback, useEffect, useRef, useState } from 'react'

export interface ScrollAffordance {
  /** Attach to the scrolling element. */
  ref: React.RefObject<HTMLDivElement | null>
  canScrollLeft: boolean
  canScrollRight: boolean
  /** Step one child into view. Children are the unit, so a step never
   *  lands mid-item. */
  scrollBy: (direction: -1 | 1) => void
}

/** A pixel of slack. Sub-pixel layout and browser zoom leave a
 *  fractional gap at the ends, which without this reads as "there is
 *  more" forever. */
const EPSILON = 2

/**
 * Tracks whether a horizontal track has more content either side, and
 * steps it one child at a time.
 *
 * The app hides native scrollbars globally (`ui-kit/theme/styles.ts`),
 * which is a deliberate house decision — no bar competes with the
 * app's chrome. The cost is that an overflowing region gives no sign
 * it overflows, so anything wider than its column needs to say so
 * itself. This supplies the two booleans that let it.
 *
 * Lives in `shared/hooks` rather than beside one page: it holds no
 * domain knowledge, and the app already has a second overflowing
 * track (`project/components/teammates-row`) with the same problem.
 */
export function useScrollAffordance(): ScrollAffordance {
  const ref = useRef<HTMLDivElement | null>(null)
  const [edges, setEdges] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  })

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const next = {
      canScrollLeft: el.scrollLeft > EPSILON,
      canScrollRight: el.scrollLeft < max - EPSILON,
    }
    // Only two booleans, and only when they actually flip. Setting a
    // fresh object on every scroll event re-rendered the whole board
    // — including the drag context — for the length of a swipe.
    setEdges((prev) =>
      prev.canScrollLeft === next.canScrollLeft && prev.canScrollRight === next.canScrollRight ? prev : next,
    )
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return

    measure()
    el.addEventListener('scroll', measure, { passive: true })

    // Catches what a scroll listener cannot: the window resizing, a
    // sidebar collapsing, or the children changing size.
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    for (const child of Array.from(el.children)) observer.observe(child)

    return () => {
      el.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [measure])

  const scrollBy = useCallback((direction: -1 | 1) => {
    const el = ref.current
    if (!el) return

    // Scroll to a child's own offset rather than by a pixel delta.
    // `scroll-snap-type` treats a relative `scrollBy` as a gesture to
    // re-snap, so a one-step nudge got pulled back to where it started
    // and the track barely moved.
    const items = Array.from(el.children) as HTMLElement[]
    if (items.length === 0) return

    const current = el.scrollLeft
    const next =
      direction === 1
        ? items.find((item) => item.offsetLeft > current + EPSILON)
        : [...items].reverse().find((item) => item.offsetLeft < current - EPSILON)

    el.scrollTo({
      left: next ? next.offsetLeft : direction === 1 ? el.scrollWidth : 0,
      behavior: 'smooth',
    })
  }, [])

  return { ref, ...edges, scrollBy }
}
