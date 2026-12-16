import { useEffect, type RefObject } from 'react'

/** Calls `onScroll` once a frame while `root` scrolls or resizes, and once when it mounts. */
export function useScrollSpy(root: RefObject<HTMLElement | null>, onScroll: () => void) {
  useEffect(() => {
    const element = root.current
    if (!element) return
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(onScroll)
    }
    const resize = new ResizeObserver(schedule)
    element.addEventListener('scroll', schedule, { passive: true })
    resize.observe(element)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      element.removeEventListener('scroll', schedule)
      resize.disconnect()
    }
  }, [root, onScroll])
}
