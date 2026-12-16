import { Box, type BoxProps } from '@chakra-ui/react'
import { useVirtualizer, useWindowVirtualizer, type Virtualizer, type VirtualItem } from '@tanstack/react-virtual'
import { useCallback, useLayoutEffect, useRef, type MutableRefObject, type ReactNode } from 'react'

export interface VirtualListProps<T> extends Omit<BoxProps, 'children'> {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  /** Pixels per row before measurement kicks in. Default 64. */
  estimateSize?: number | ((index: number) => number)
  /** Rows rendered above/below the viewport. Default 8. */
  overscan?: number
  /** Stable key per item. Falls back to index when omitted (fine for
   *  append-only lists, problematic if items reorder). */
  getItemKey?: (item: T, index: number) => string | number
  /** Fires when the visible window crosses the top — typical use is
   *  fetch-older infinite scroll. */
  onStartReached?: () => void
  /** Fires when the visible window crosses the bottom. */
  onEndReached?: () => void
  /** How many items from each edge before `onStartReached` /
   *  `onEndReached` fire. Default 3. */
  reachThreshold?: number
  /** When true, the list virtualises against the window scroll
   *  rather than an internal scroll container. Use this for tab /
   *  page content that should scroll with the page; the wrapper
   *  stays auto-height with no nested scrollbar. Default false. */
  windowScroll?: boolean
  /** Given the parent-scroll container too, for a caller that scrolls it itself, such as one that follows the
   *  newest row. Ignored with `windowScroll`. */
  scrollRef?: MutableRefObject<HTMLDivElement | null>
}

/** How many rows to show when the virtualiser cannot size itself.
 *  A screenful is the point: enough to give the container a real
 *  height, which is what wakes the virtualiser up. */
const FALLBACK_ROWS = 12

/**
 * Virtualised list with optional infinite-scroll edge callbacks.
 *
 * A list that has items always renders some of them. The virtualiser
 * computes no range at all while its scroll container measures zero
 * — which is what a tab panel hidden with `display: none` measures —
 * and a container whose height comes from its own content then has
 * nothing left to grow it back, so the list stayed blank after the
 * reader came back to the tab. `VirtualBody` falls back to the first
 * rows in flow in that state, and `measureVisible` refuses to record
 * a hidden row as zero high, so the sizes survive the round trip.
 *
 * Two scroll modes:
 *   - **parent-scroll (default)** — the component owns its own
 *     scroll container; pass `maxH` (or any sizing prop) so the
 *     parent has a bounded height for scrolling to take effect.
 *     Best for embedded surfaces like drawers, sidebars, modals.
 *   - **window-scroll** (`windowScroll`) — the list flows in the
 *     document and the window does the scrolling. Best for main
 *     page / tab content that shouldn't have a nested scrollbar.
 */
export function VirtualList<T>(props: VirtualListProps<T>) {
  return props.windowScroll ? <WindowVirtualList {...props} /> : <ParentVirtualList {...props} />
}

// ── parent-scroll variant ────────────────────────────────────────

function ParentVirtualList<T>({
  items,
  renderItem,
  estimateSize = 64,
  overscan = 8,
  getItemKey,
  onStartReached,
  onEndReached,
  reachThreshold = 3,
  windowScroll: _windowScroll,
  scrollRef,
  ...rest
}: VirtualListProps<T>) {
  const parentRef = useRef<HTMLDivElement | null>(null)
  const setParent = useCallback(
    (element: HTMLDivElement | null) => {
      parentRef.current = element
      if (scrollRef) scrollRef.current = element
    },
    [scrollRef],
  )

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: toEstimate(estimateSize),
    measureElement: measureVisible,
    overscan,
    getItemKey: getItemKey ? (index) => getItemKey(items[index]!, index) : undefined,
  })

  const virtualItems = virtualizer.getVirtualItems()
  useEdgeCallbacks({
    items,
    virtualItems,
    onStartReached,
    onEndReached,
    reachThreshold,
  })

  return (
    <Box ref={setParent} overflowY="auto" overflowX="hidden" {...rest}>
      <VirtualBody
        totalSize={virtualizer.getTotalSize()}
        virtualItems={virtualItems}
        items={items}
        renderItem={renderItem}
        measureElement={virtualizer.measureElement}
      />
    </Box>
  )
}

// ── window-scroll variant ────────────────────────────────────────

function WindowVirtualList<T>({
  items,
  renderItem,
  estimateSize = 64,
  overscan = 8,
  getItemKey,
  onStartReached,
  onEndReached,
  reachThreshold = 3,
  windowScroll: _windowScroll,
  scrollRef: _scrollRef,
  ...rest
}: VirtualListProps<T>) {
  // `useWindowVirtualizer` needs to know how far the list sits from
  // the top of the document so scroll offsets line up — measure the
  // wrapper once after mount and pass it as `scrollMargin`.
  const parentRef = useRef<HTMLDivElement>(null)
  const scrollMarginRef = useRef(0)
  useLayoutEffect(() => {
    scrollMarginRef.current = parentRef.current?.offsetTop ?? 0
  }, [])

  const virtualizer = useWindowVirtualizer({
    count: items.length,
    estimateSize: toEstimate(estimateSize),
    measureElement: measureVisible,
    overscan,
    scrollMargin: scrollMarginRef.current,
    getItemKey: getItemKey ? (index) => getItemKey(items[index]!, index) : undefined,
  })

  const virtualItems = virtualizer.getVirtualItems()
  useEdgeCallbacks({
    items,
    virtualItems,
    onStartReached,
    onEndReached,
    reachThreshold,
  })

  return (
    <Box ref={parentRef} {...rest}>
      <VirtualBody
        totalSize={virtualizer.getTotalSize()}
        virtualItems={virtualItems}
        items={items}
        renderItem={renderItem}
        measureElement={virtualizer.measureElement}
        scrollMargin={scrollMarginRef.current}
      />
    </Box>
  )
}

// ── shared body ──────────────────────────────────────────────────

interface VirtualBodyProps<T> {
  totalSize: number
  virtualItems: VirtualItem[]
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  measureElement: Virtualizer<any, Element>['measureElement']
  /** Subtract this from each row's `start` in window-scroll mode
   *  so absolutely-positioned rows land at the right offset. */
  scrollMargin?: number
}

function VirtualBody<T>({
  totalSize,
  virtualItems,
  items,
  renderItem,
  measureElement,
  scrollMargin = 0,
}: VirtualBodyProps<T>) {
  // No range, but rows to show: the container measured zero, which is
  // what a hidden tab panel measures. These sit in flow rather than
  // absolutely, so they give the container the height the virtualiser
  // needs before it can take over.
  if (virtualItems.length === 0 && items.length > 0) {
    return (
      <Box w="full">
        {items.slice(0, FALLBACK_ROWS).map((item, index) => (
          <Box key={index} w="full">
            {renderItem(item, index)}
          </Box>
        ))}
      </Box>
    )
  }

  return (
    <Box position="relative" h={`${totalSize}px`} w="full">
      {virtualItems.map((virtualRow) => (
        <Box
          key={virtualRow.key}
          ref={measureElement}
          data-index={virtualRow.index}
          position="absolute"
          top={0}
          left={0}
          w="full"
          transform={`translateY(${virtualRow.start - scrollMargin}px)`}
        >
          {renderItem(items[virtualRow.index]!, virtualRow.index)}
        </Box>
      ))}
    </Box>
  )
}

// ── helpers ──────────────────────────────────────────────────────

/**
 * A row's height, ignoring the zero a hidden row reports.
 *
 * Everything inside `display: none` measures zero, and the
 * virtualiser caches what it is told. One tab switch could zero every
 * row it had measured, which collapses the list's total height, which
 * collapses the container the height was holding open — and a
 * container with no height computes no range, so the rows never come
 * back to be measured again. Keeping the last known size breaks that
 * circle.
 */
function measureVisible<TItemElement extends Element>(
  element: TItemElement,
  entry: ResizeObserverEntry | undefined,
  instance: Virtualizer<any, TItemElement>,
): number {
  const box = entry?.borderBoxSize?.[0]
  const size = Math.round(box ? box.blockSize : element.getBoundingClientRect().height)
  if (size > 0) return size
  const index = Number((element as unknown as HTMLElement).dataset?.index)
  return instance.measurementsCache[index]?.size ?? 0
}

function toEstimate(estimateSize: number | ((index: number) => number)): (index: number) => number {
  return typeof estimateSize === 'function' ? estimateSize : () => estimateSize as number
}

interface EdgeCallbackArgs<T> {
  items: T[]
  virtualItems: VirtualItem[]
  onStartReached?: () => void
  onEndReached?: () => void
  reachThreshold: number
}

/** Shared edge-detection logic — fires the start/end callbacks at
 *  most once per items-length so a steady-state scroll near the
 *  bottom doesn't loop forever. */
function useEdgeCallbacks<T>({
  items,
  virtualItems,
  onStartReached,
  onEndReached,
  reachThreshold,
}: EdgeCallbackArgs<T>) {
  const fireEdgesRef = useRef({ start: 0, end: 0 })
  const first = virtualItems[0]
  const last = virtualItems[virtualItems.length - 1]

  if (onStartReached && first && first.index <= reachThreshold && fireEdgesRef.current.start !== items.length) {
    fireEdgesRef.current.start = items.length
    queueMicrotask(onStartReached)
  }
  if (
    onEndReached &&
    last &&
    last.index >= items.length - 1 - reachThreshold &&
    fireEdgesRef.current.end !== items.length
  ) {
    fireEdgesRef.current.end = items.length
    queueMicrotask(onEndReached)
  }
}
