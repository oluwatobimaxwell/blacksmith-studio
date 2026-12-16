import { useEffect, useState, type RefObject } from 'react'

export interface ContentBoxSize {
  width: number
  height: number
}

/**
 * An element's own content box — its size minus its own padding.
 *
 * `clientWidth`/`clientHeight` already exclude border and any
 * scrollbar; padding is the only thing left to strip out to get the
 * area actually available to lay content into. Read live off computed
 * style rather than a fixed number so a responsive padding token
 * (different at each breakpoint) stays correct without this hook
 * knowing anything about breakpoints.
 */
export function useContentBoxSize(ref: RefObject<HTMLElement | null>): ContentBoxSize {
  const [size, setSize] = useState<ContentBoxSize>({ width: 0, height: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    function measure(target: HTMLElement) {
      const style = getComputedStyle(target)
      const width = target.clientWidth - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0')
      const height = target.clientHeight - parseFloat(style.paddingTop || '0') - parseFloat(style.paddingBottom || '0')
      // Skip the update when nothing actually changed. `setSize`
      // always returns a new object literal, so without this check a
      // caller whose `ref` isn't identity-stable across renders (a
      // `useRef()` always is; a value re-built each render is not)
      // would re-run this effect, measure the same numbers, and
      // re-render forever.
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
    }
    measure(el)
    if (typeof ResizeObserver === 'undefined') return
    // The callback ignores the entry and re-measures `el` directly
    // rather than reading `entry.contentRect` — that rect is already
    // padding-excluded, a different box than `clientWidth`, and mixing
    // the two conventions is exactly how this kind of measurement
    // silently drifts.
    const observer = new ResizeObserver(() => measure(el))
    observer.observe(el)
    return () => observer.disconnect()
    // `ref.current` is in the deps on purpose. A `useRef` object never
    // changes identity, so an effect keyed on the ref alone runs once —
    // and if the element it points at had not been rendered yet, that
    // one run observes nothing and there is never another. The size
    // then stays 0 forever, silently, and every caller that scales by
    // it falls back to 1. Comparing the element re-subscribes on the
    // first render after it attaches. That is a net, not a licence:
    // callers should keep the measured element mounted, because this
    // only catches up once something else re-renders them.
  }, [ref, ref.current])

  return size
}
