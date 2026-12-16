import { useEffect, useRef } from 'react'

interface Args {
  isOpen: boolean
  isLoading: boolean
  hasAny: boolean
  start: () => void
}

/** A first plain chat started once the panel is open on a project the person has none on yet, so there is always one
 *  to write in. Asked for once, however often the panel redraws while it is made. */
export function useFirstPlainChat({ isOpen, isLoading, hasAny, start }: Args) {
  const asked = useRef(false)
  useEffect(() => {
    if (!isOpen || isLoading || hasAny || asked.current) return
    asked.current = true
    start()
  }, [isOpen, isLoading, hasAny, start])
}
