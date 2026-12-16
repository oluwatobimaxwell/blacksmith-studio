import { useEffect, useRef } from 'react'

export interface AutoLoad {
  /** Put this on the element that sits below the last row. */
  ref: React.RefObject<HTMLDivElement | null>
  /** False where `IntersectionObserver` is missing — the caller owes
   *  the reader a button instead, or the rest of the list is
   *  unreachable. */
  isSupported: boolean
}

/**
 * Calls `onReach` when an element comes near the viewport.
 *
 * The margin is deliberate: asking for the next rows a screen early
 * means they are usually there by the time the reader arrives, which
 * is the whole difference between infinite scroll and a stutter.
 */
export function useAutoLoad(enabled: boolean, onReach: () => void): AutoLoad {
  const ref = useRef<HTMLDivElement | null>(null)
  const isSupported = typeof IntersectionObserver !== 'undefined'
  const latest = useRef(onReach)
  latest.current = onReach

  useEffect(() => {
    if (!enabled || !isSupported) return
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current()
      },
      { rootMargin: '400px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [enabled, isSupported])

  return { ref, isSupported }
}
