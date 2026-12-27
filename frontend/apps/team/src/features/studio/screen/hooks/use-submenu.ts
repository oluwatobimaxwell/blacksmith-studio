import { type FocusEvent, useEffect, useRef, useState } from 'react'

/** How long the pointer may be off a submenu, crossing to its list, before it shuts. */
const CLOSE_DELAY_MS = 150
/** The list's width, to know whether it fits on the right of its line. */
const LIST_WIDTH = 300

/** A list that opens beside its line on hover, focus or a click, as Claude's menus do: shut a moment after the pointer
 *  leaves both, and on the left of the line when the window has no room on its right. */
export function useSubmenu() {
  const [isOpen, setOpen] = useState(false)
  const [side, setSide] = useState<'right' | 'left'>('right')
  const lineRef = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const open = () => {
    clearTimeout(timer.current)
    const right = lineRef.current?.getBoundingClientRect().right ?? 0
    setSide(right + LIST_WIDTH > window.innerWidth ? 'left' : 'right')
    setOpen(true)
  }
  const shutSoon = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS)
  }
  return {
    isOpen,
    side,
    width: LIST_WIDTH,
    lineRef,
    toggle: () => (isOpen ? setOpen(false) : open()),
    frame: {
      onMouseEnter: open,
      onMouseLeave: shutSoon,
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
      },
    },
  }
}
