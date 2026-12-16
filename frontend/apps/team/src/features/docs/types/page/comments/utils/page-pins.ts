import { StatusE46Enum, type ArtifactThread } from '@blacksmith/api'
import type { SnipArea } from '@blacksmith/snip-agent/protocol'
import type { PinSpot } from '../../../../comments'
import { pageSelector } from './page-anchor'

/** The open threads on elements, each with the selector of its element. */
function openElementThreads(threads: readonly ArtifactThread[]) {
  return threads.flatMap((thread) => {
    const selector = thread.status === StatusE46Enum.OPEN ? pageSelector(thread.anchor) : null
    return selector ? [{ id: thread.id, selector }] : []
  })
}

/** The selectors of the open threads on elements, each once: what the page follows for their pins. */
export function pinnedSelectors(threads: readonly ArtifactThread[]): string[] {
  return [...new Set(openElementThreads(threads).map((thread) => thread.selector))]
}

/** The pins of the open threads on elements the page still has, at each element's top right corner. A thread on the
 *  whole page, or on an element that is gone, shows only in the panel. */
export function pagePins(threads: readonly ArtifactThread[], boxes: Record<string, SnipArea | null>): PinSpot[] {
  return openElementThreads(threads).flatMap(({ id, selector }) => {
    const box = boxes[selector]
    return box ? [{ id, left: box.x + box.width, top: box.y }] : []
  })
}
