import { useEffect, useState, type RefObject } from 'react'

export interface UseInViewOptions {
  /** How far outside the viewport still counts as "in view". Generous
   *  by default so content is ready before the reader reaches it. */
  rootMargin?: string
  /** Stay true once it has been true. For work that is wasteful to
   *  undo — a fetch already made, a frame already warmed. */
  once?: boolean
}

/**
 * Whether an element is near the viewport.
 *
 * Exists so a list can defer per-item work — a request, a mounted
 * iframe — until the item is worth paying for, and (without `once`)
 * drop it again when the reader scrolls away.
 */
export function useInView(
  ref: RefObject<Element | null>,
  { rootMargin = '600px', once = false }: UseInViewOptions = {},
): boolean {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      // No observer (jsdom, very old browsers) — degrade to "visible"
      // rather than never rendering anything.
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting)
        if (isVisible) {
          setInView(true)
          if (once) observer.disconnect()
        } else if (!once) {
          setInView(false)
        }
      },
      { rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, rootMargin, once])

  return inView
}
