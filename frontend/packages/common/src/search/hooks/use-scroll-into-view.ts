import { useEffect, useRef } from 'react'

/**
 * Keep the highlighted row inside the scroll port. `nearest` rather
 * than `center`: recentring on every arrow press makes the whole list
 * slide under a cursor that is supposed to be the thing moving.
 */
export function useScrollIntoView<T extends HTMLElement>(isActive: boolean) {
  const ref = useRef<T>(null)

  useEffect(() => {
    if (!isActive) return
    ref.current?.scrollIntoView({ block: 'nearest' })
  }, [isActive])

  return ref
}
