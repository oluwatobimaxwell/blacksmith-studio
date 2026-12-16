import { useEffect, useLayoutEffect, type RefObject } from 'react'
import { fitTextarea } from './utils/fit-textarea'

/**
 * Auto-grows a textarea to fit its content, capped at `maxHeight` pixels when given, as the
 * value changes and again whenever its width does: one measured while a
 * panel was still opening, narrow enough to wrap every word, would
 * otherwise keep that height once the panel is wide.
 */
export function useAutoGrowTextarea({
  ref,
  value,
  maxHeight,
}: {
  ref: RefObject<HTMLTextAreaElement | null>
  value: string
  maxHeight?: number
}) {
  useLayoutEffect(() => {
    if (ref.current) fitTextarea(ref.current, maxHeight)
  }, [ref, value, maxHeight])

  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let width = el.clientWidth
    // Only a change of width refits; the height this sets would otherwise call it again.
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      fitTextarea(el, maxHeight)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, maxHeight])
}
