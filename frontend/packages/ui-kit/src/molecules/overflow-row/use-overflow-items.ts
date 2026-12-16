import { useLayoutEffect, useRef, useState } from 'react'

/** Room kept for the button that holds what does not fit. */
const MORE_WIDTH = 36

interface Item {
  key: string
  isPinned: boolean
}

/** Which of a row's items fit in its width, the rest going behind a button: the pinned first, then the others in order.
 *  Each item's width is kept from when it last showed, so one moved out can come back once there is room for it. */
export function useOverflowItems(items: readonly Item[], gap: number) {
  const rowRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef(new Map<string, HTMLElement>())
  const widths = useRef(new Map<string, number>())
  const [hidden, setHidden] = useState<readonly string[]>([])

  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row) return
    const fit = () => {
      itemRefs.current.forEach((item, key) => widths.current.set(key, item.offsetWidth))
      const room = row.clientWidth
      const width = (keys: readonly Item[]) =>
        keys.reduce((sum, item) => sum + (widths.current.get(item.key) ?? 0), 0) + gap * Math.max(keys.length - 1, 0)
      const shown: Item[] = []
      // A row not laid out yet has no width to go by: everything shows until it does.
      if (room === 0 || width(items) <= room) shown.push(...items)
      else {
        const pinned = items.filter((item) => item.isPinned)
        shown.push(...pinned)
        for (const item of items) {
          if (item.isPinned) continue
          if (width([...shown, item]) + gap + MORE_WIDTH > room) break
          shown.push(item)
        }
      }
      const next = items.filter((item) => !shown.includes(item)).map((item) => item.key)
      setHidden((current) => (current.join() === next.join() ? current : next))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(row)
    return () => observer.disconnect()
  })

  return { rowRef, itemRefs, hidden: new Set(hidden) }
}
