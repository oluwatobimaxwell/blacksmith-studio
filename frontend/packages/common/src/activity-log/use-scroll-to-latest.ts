import { useEffect, useRef } from 'react'
import { isNearBottom } from './is-near-bottom'

interface Follow {
  /** The scroller being watched, which may mount after the hook does. */
  node: HTMLDivElement | null
  /** Whether the reader is at the end, as of their last scroll. */
  isFollowing: boolean
  jump: string
  frame: number
  stopWatching: () => void
}

/**
 * Keeps a scrolling list on its newest entry while the reader is at its end, and leaves it where they put it once they
 * scroll up to read something, until they come back down.
 *
 * `latest` is a cheap signature of the newest entry (a count, its id and length, or the text itself) rather than the
 * list, so a redraw that changed nothing at the end moves nothing. `jump` is for the reader's own doing, such as a
 * message they just sent: when it changes the list goes to the end whatever they were reading.
 *
 * Opened at the end at once; after that, scrolled in the next frame, not as each change lands: a reply streams in several changes a frame, and each scroll
 * would make the browser lay the list out again to learn how tall it now is.
 */
export function useScrollToLatest(latest: number | string, jump: string = '') {
  const ref = useRef<HTMLDivElement>(null)
  const follow = useRef<Follow>({ node: null, isFollowing: true, jump, frame: 0, stopWatching: () => {} })

  useEffect(() => {
    const node = ref.current
    const was = follow.current
    if (!node) return
    if (node !== was.node) {
      was.stopWatching()
      const onScroll = () => {
        was.isFollowing = isNearBottom(node)
      }
      node.addEventListener('scroll', onScroll, { passive: true })
      was.stopWatching = () => node.removeEventListener('scroll', onScroll)
      was.node = node
      // Opened at its end at once, rather than drawn at the top for a frame, and again in the next: a list that skips
      // what is off screen learns how tall its last entries are once they are drawn.
      node.scrollTop = node.scrollHeight
      was.frame = requestAnimationFrame(() => {
        if (was.isFollowing) node.scrollTop = node.scrollHeight
      })
      return
    }
    // A new one only: the message going from sending to sent clears it, which is no reason to move the reader.
    if (jump !== was.jump) {
      if (jump) was.isFollowing = true
      was.jump = jump
    }
    if (!was.isFollowing) return
    cancelAnimationFrame(was.frame)
    was.frame = requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight
    })
  }, [latest, jump])

  useEffect(
    () => () => {
      cancelAnimationFrame(follow.current.frame)
      follow.current.stopWatching()
    },
    [],
  )

  return ref
}
