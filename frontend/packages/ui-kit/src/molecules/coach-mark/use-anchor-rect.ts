import { useEffect, useState } from 'react'

export interface AnchorRect {
  top: number
  left: number
  width: number
  height: number
}

/**
 * Where an element is on screen right now, kept current.
 *
 * Viewport coordinates rather than document ones, because what reads
 * this is `position: fixed` — a popover that scrolled away from the
 * thing it points at is worse than no popover.
 *
 * Scroll is listened for in the capture phase, which is the only way
 * to hear about a scroll inside a pane. This app is full of them, and
 * a listener on `window` alone hears nothing when the element moves
 * inside one.
 *
 * `null` when there is no element, which is how a caller finds out
 * that the thing it wanted to point at is not on this screen.
 */
export function useAnchorRect(element: HTMLElement | null, isEnabled = true): AnchorRect | null {
  const [rect, setRect] = useState<AnchorRect | null>(null)

  useEffect(() => {
    if (!element || !isEnabled) {
      setRect(null)
      return
    }

    let frame = 0

    const measure = () => {
      frame = 0
      const box = element.getBoundingClientRect()
      // Only when it actually moved. The listener below hears every
      // scroll in the app, most of them in panes nowhere near this
      // element, and a fresh object each time would commit the whole
      // card on each one.
      setRect((previous) =>
        previous &&
        previous.top === box.top &&
        previous.left === box.left &&
        previous.width === box.width &&
        previous.height === box.height
          ? previous
          : {
              top: box.top,
              left: box.left,
              width: box.width,
              height: box.height,
            },
      )
    }

    // One measurement per frame however many events arrive in it: a
    // trackpad flick delivers scrolls faster than the screen redraws,
    // and each measurement forces layout.
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(measure)
    }

    measure()
    window.addEventListener('resize', schedule)
    // Capture, so a scroll inside any pane between here and the
    // document reaches this too.
    window.addEventListener('scroll', schedule, true)

    // Layout can move without either event: a rail opening, an image
    // landing, a list growing above it.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    observer?.observe(element)

    return () => {
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule, true)
      observer?.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [element, isEnabled])

  return rect
}
