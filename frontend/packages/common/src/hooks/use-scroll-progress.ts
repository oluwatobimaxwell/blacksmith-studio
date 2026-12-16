import { useEffect, useRef } from 'react'

/** Thumb width as a percentage of the rail. */
export const THUMB_PERCENT = 45

/** How far the thumb travels, expressed in its *own* width — which is
 *  what a percentage `translateX` is relative to. It crosses the rail's
 *  remaining `100 - THUMB_PERCENT`, so in thumb-widths that is
 *  `(100 - THUMB_PERCENT) / THUMB_PERCENT`. Derived rather than typed
 *  as a magic number so changing the thumb width can't silently leave
 *  it stopping short or running off the end. */
const TRAVEL_PERCENT = ((100 - THUMB_PERCENT) / THUMB_PERCENT) * 100

/**
 * Drives a scroll-position indicator without re-rendering anything.
 *
 * Position changes on every frame of a scroll, and React state is the
 * wrong place to keep it: the board's first version of this line held
 * `progress` in state, so a swipe re-rendered the whole board —
 * `DndContext` and every card — for the length of the gesture, mid-drag.
 * That is why the line was removed rather than fixed at the time.
 *
 * So the value never enters React. The hook writes `transform` straight
 * onto the thumb node, coalesced to one write per animation frame. The
 * component holding it renders once and never again.
 */
export function useScrollProgress(
  trackRef: React.RefObject<HTMLElement | null>,
): React.RefObject<HTMLDivElement | null> {
  const thumbRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    let frame = 0

    const paint = () => {
      frame = 0
      const thumb = thumbRef.current
      if (!thumb) return
      const max = track.scrollWidth - track.clientWidth
      const ratio = max > 0 ? Math.min(1, Math.max(0, track.scrollLeft / max)) : 0
      thumb.style.transform = `translateX(${ratio * TRAVEL_PERCENT}%)`
    }

    const schedule = () => {
      // Scroll fires far faster than the screen repaints; one write
      // per frame is all that can be seen.
      if (frame) return
      frame = requestAnimationFrame(paint)
    }

    paint()
    track.addEventListener('scroll', schedule, { passive: true })

    // The ratio depends on the track's own size too, so a resized
    // window or a collapsed sidebar has to repaint it.
    const observer = new ResizeObserver(schedule)
    observer.observe(track)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      track.removeEventListener('scroll', schedule)
      observer.disconnect()
    }
  }, [trackRef])

  return thumbRef
}
