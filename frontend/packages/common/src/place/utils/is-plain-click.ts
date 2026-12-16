import type { MouseEvent } from 'react'

/** A left click with no key held: one a link may take over, where the others open a new tab or window. */
export function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}
