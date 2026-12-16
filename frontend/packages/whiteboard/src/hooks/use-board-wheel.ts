import { useEffect, type RefObject } from 'react'
import { useBoardApi } from '../store/board-store-context'
import { panned, zoomedAt } from '../canvas/viewport'

/** The wheel on the board: scrolling moves the view, and with ⌘ or Ctrl held (or a pinch) zooms it at the pointer. */
export function useBoardWheel(surface: RefObject<SVGSVGElement | null>) {
  const store = useBoardApi()
  useEffect(() => {
    const element = surface.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { view, setView } = store.getState()
      if (event.ctrlKey || event.metaKey) {
        const rect = element.getBoundingClientRect()
        const at = { x: event.clientX - rect.left, y: event.clientY - rect.top }
        setView(zoomedAt(view, at, Math.exp(-event.deltaY * 0.01)))
      } else setView(panned(view, -event.deltaX, -event.deltaY))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [surface, store])
}
