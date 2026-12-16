import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDisclosure, useLocalStorage } from '@blacksmith/ui-kit'

/** Remembered across pages and visits: a person who folds the sidebar away wants it away everywhere. */
const COLLAPSED_KEY = 'studio:inner-sidebar-collapsed'
/** How long the pointer rests on a rail entry before its sidebar shows: a sweep down the rail opens none on the way. */
const HOVER_MS = 90
/** How long after the pointer leaves the rail or the sidebar before a peek closes: long enough to cross between them. */
const LEAVE_MS = 250

/**
 * The frame's inner sidebar: whether it is folded away, and, while it is, whether it is out over the page because the
 * pointer is on the rail or on the sidebar itself, and which page's sidebar is out. On a rail entry it is that page's;
 * on the open page's entry or the rail around the entries, the open page's own. The toggle folds it or keeps it open,
 * and so does opening a page from the rail; a peek never does. `isFilled` says the sidebar shown has anything to show:
 * a page with nothing in it yet has none. On a phone it is a sheet from the side instead, open or shut.
 */
export function useInnerSidebarState(activeKey: string | null) {
  const [isCollapsed, setCollapsed] = useLocalStorage<boolean>(COLLAPSED_KEY, false)
  const [isPeeking, setPeeking] = useState(false)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [isFilled, setFilled] = useState(false)
  const { isOpen: isSheetOpen, onOpen: openSheet, onClose: closeSheet } = useDisclosure()
  const timer = useRef<number | null>(null)
  const peeking = useRef(false)
  peeking.current = isCollapsed && isPeeking

  const hold = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
  }, [])
  const later = useCallback(
    (ms: number, run: () => void) => {
      hold()
      timer.current = window.setTimeout(run, ms)
    },
    [hold],
  )
  /** The pointer on a rail entry, by its key, or on the rail around them (`null`): that page's sidebar out, once it
   *  rests there. Back on the rail from a sidebar already out, it stays as it is. */
  const hover = useCallback(
    (key: string | null) => {
      if (!isCollapsed) return
      if (key === null && peeking.current) return hold()
      later(HOVER_MS, () => {
        setHoveredKey(key)
        setPeeking(true)
      })
    },
    [isCollapsed, hold, later],
  )
  const unpeek = useCallback(() => later(LEAVE_MS, () => setPeeking(false)), [later])
  const settle = useCallback(
    (collapsed: boolean) => {
      hold()
      setPeeking(false)
      setHoveredKey(null)
      setCollapsed(collapsed)
    },
    [hold, setCollapsed],
  )
  const toggle = useCallback(() => settle(!isCollapsed), [settle, isCollapsed])
  /** A page opened from the rail: its sidebar kept open from now on. */
  const pin = useCallback(() => settle(false), [settle])
  useEffect(() => hold, [hold])

  /** The page whose sidebar is shown: the hovered one while folded away, else the open page. */
  const shownKey = (isCollapsed && hoveredKey) || activeKey
  return useMemo(
    () => ({
      isCollapsed,
      /** Out over the page for now, while folded away. */
      isPeeking: isCollapsed && isPeeking,
      shownKey,
      /** Another page's sidebar is shown in place of the open page's. */
      isPreviewing: shownKey !== activeKey,
      isFilled,
      setFilled,
      hover,
      unpeek,
      hold,
      toggle,
      pin,
      /** On a phone: the sidebar out over the page as a sheet. */
      isSheetOpen,
      openSheet,
      closeSheet,
    }),
    [
      isCollapsed,
      isPeeking,
      shownKey,
      activeKey,
      isFilled,
      hover,
      unpeek,
      hold,
      toggle,
      pin,
      isSheetOpen,
      openSheet,
      closeSheet,
    ],
  )
}

export type InnerSidebarState = ReturnType<typeof useInnerSidebarState>
