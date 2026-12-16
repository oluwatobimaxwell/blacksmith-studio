import type { MouseEvent } from 'react'

/** A click handler that keeps the click to the element it is on, so the space round the radar, which clears the
 *  place picked, never sees it. */
export function clickHere(action: () => void) {
  return (event: MouseEvent) => {
    event.stopPropagation()
    action()
  }
}
