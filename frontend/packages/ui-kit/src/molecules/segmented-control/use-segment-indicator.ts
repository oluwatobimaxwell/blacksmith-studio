import { useLayoutEffect, useRef, useState } from 'react'

export interface SegmentIndicator {
  left: number
  width: number
  /** False until the first measure, so the pill appears in place rather
   *  than sliding in from the edge. */
  isPlaced: boolean
}

/** Where the active segment sits in its well, kept current as the
 *  value, the labels or the width change. */
export function useSegmentIndicator(activeKey: string) {
  const wellRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState<SegmentIndicator | null>(null)

  useLayoutEffect(() => {
    const well = wellRef.current
    if (!well) return
    const measure = () => {
      const active = well.querySelector<HTMLElement>(`[data-segment="${CSS.escape(activeKey)}"]`)
      if (!active) return setIndicator(null)
      setIndicator((prev) => ({ left: active.offsetLeft, width: active.offsetWidth, isPlaced: prev !== null }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(well)
    return () => observer.disconnect()
  }, [activeKey])

  return { wellRef, indicator }
}
