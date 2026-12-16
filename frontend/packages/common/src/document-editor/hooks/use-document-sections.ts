import { useCallback, useRef, useState } from 'react'
import { activeSection } from '../utils/active-section'
import { useScrollSpy } from './use-scroll-spy'

/** How far below the top of the scrolling area a section's top counts as reached. */
const READING_LINE = 120
/** The room left above a section scrolled to. */
const SCROLL_MARGIN = 32
/** How long a scroll can pause before a jump is taken as finished. */
const SETTLE_MS = 150

/**
 * The document's sections and where the reader is among them. The document scrolls inside `scrollRef`; each section
 * gives `register(id)` its element; `activeId` follows the scroll, and `scrollTo` brings a section up. A jump holds
 * on the section it was asked for until the scroll settles, so the outline does not flicker through the ones it
 * passes on the way.
 */
export function useDocumentSections() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const elements = useRef(new Map<string, HTMLElement>())
  const refs = useRef(new Map<string, (element: HTMLElement | null) => void>())
  const pinned = useRef<{ id: string; timer: number } | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  const measure = useCallback(() => {
    const root = scrollRef.current
    if (!root) return
    if (pinned.current) {
      window.clearTimeout(pinned.current.timer)
      pinned.current.timer = window.setTimeout(() => (pinned.current = null), SETTLE_MS)
      return
    }
    const rootTop = root.getBoundingClientRect().top
    const tops = [...elements.current].map(([id, element]) => ({
      id,
      top: element.getBoundingClientRect().top - rootTop,
    }))
    const atBottom = root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 2
    setActiveId(activeSection(tops, READING_LINE, atBottom))
  }, [])

  useScrollSpy(scrollRef, measure)

  const register = useCallback(
    (id: string) => {
      let ref = refs.current.get(id)
      if (!ref) {
        ref = (element: HTMLElement | null) => {
          if (element) elements.current.set(id, element)
          else elements.current.delete(id)
          measure()
        }
        refs.current.set(id, ref)
      }
      return ref
    },
    [measure],
  )

  const scrollTo = useCallback((id: string) => {
    const root = scrollRef.current
    const element = elements.current.get(id)
    if (!root || !element) return
    const top = element.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - SCROLL_MARGIN
    if (pinned.current) window.clearTimeout(pinned.current.timer)
    pinned.current = { id, timer: window.setTimeout(() => (pinned.current = null), SETTLE_MS * 4) }
    setActiveId(id)
    root.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' })
  }, [])

  return { scrollRef, activeId, register, scrollTo }
}

export type DocumentSections = ReturnType<typeof useDocumentSections>
