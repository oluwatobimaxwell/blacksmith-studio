import { useEffect, useState } from 'react'

/**
 * An element's width, kept up to date as it resizes. `ref` is a callback,
 * so it measures the element whenever it appears, such as once data has
 * loaded. Zero until the first measurement.
 */
export function useElementWidth<T extends HTMLElement = HTMLDivElement>() {
  const [element, setElement] = useState<T | null>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return { ref: setElement, width }
}
