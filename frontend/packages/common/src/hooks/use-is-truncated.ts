import { useLayoutEffect, useRef, useState } from 'react'

/** Whether a one-line element's text is cut off, kept current as it
 *  resizes. Lets a tooltip offer the full text only when it is needed. */
export function useIsTruncated<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null)
  const [isTruncated, setTruncated] = useState(false)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => setTruncated(element.scrollWidth > element.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [text])

  return { ref, isTruncated }
}
