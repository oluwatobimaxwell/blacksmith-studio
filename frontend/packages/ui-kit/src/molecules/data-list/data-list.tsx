import type { ReactNode } from 'react'
import { Button } from '../../atoms/button'
import { Flex, type FlexProps } from '../../atoms/flex'
import { Skeleton } from '../../atoms/skeleton'

export interface DataListProps<T> extends Omit<FlexProps, 'children' | 'gap'> {
  /** The data to render. */
  items: T[]
  /** How each row is rendered. */
  renderItem: (item: T, index: number) => ReactNode
  /** Stable React key per item — falls back to index when omitted. */
  getItemKey?: (item: T, index: number) => string | number

  // ── Loading ────────────────────────────────────────────────────────
  isLoading?: boolean
  /** Number of skeleton rows during the initial load. Defaults to 3. */
  skeletonCount?: number
  /** Height of each skeleton row. Defaults to `64px`. */
  skeletonHeight?: string | number
  /** Border radius token for skeleton rows. Defaults to `md`. */
  skeletonBorderRadius?: string
  /** Draw each loading row yourself instead of a plain block. A
   *  skeleton shaped like the row it stands in for reads as content
   *  arriving; a rectangle reads as a rectangle, and it moves
   *  everything below it when the real row turns out to be a
   *  different height. */
  renderSkeleton?: (index: number) => ReactNode

  // ── Empty ──────────────────────────────────────────────────────────
  /** What to render when `items` is empty after loading. Omit to render
   *  nothing in the empty case. */
  emptyState?: ReactNode

  // ── Presentation ───────────────────────────────────────────────────
  /** Dim the rendered rows (used inside archived / history panels). */
  isDimmed?: boolean
  /** Spacing between rows. Defaults to `sm`. */
  rowGap?: FlexProps['gap']

  // ── Load more (optional) ──────────────────────────────────────────
  hasMore?: boolean
  isLoadingMore?: boolean
  onLoadMore?: () => void
  /** Copy for the load-more button. Defaults to "Load more". */
  loadMoreLabel?: string
}

/**
 * Shared shell for resource-list pages — skeleton loader, empty
 * state, optional dimming for archived / history views, and an
 * optional "Load more" footer. Generic over the row type; the caller
 * supplies `items` and a `renderItem`. Data fetching lives outside.
 */
export function DataList<T>({
  items,
  renderItem,
  getItemKey,
  isLoading = false,
  skeletonCount = 3,
  skeletonHeight = '64px',
  skeletonBorderRadius = 'md',
  renderSkeleton,
  emptyState,
  isDimmed = false,
  rowGap = 'md',
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  loadMoreLabel = 'Load more',
  ...rest
}: DataListProps<T>) {
  if (isLoading && items.length === 0) {
    return (
      <Flex direction="column" gap={rowGap} {...rest}>
        {Array.from({ length: skeletonCount }).map((_, i) =>
          renderSkeleton ? (
            <Flex key={i} direction="column">
              {renderSkeleton(i)}
            </Flex>
          ) : (
            <Skeleton key={i} h={skeletonHeight} borderRadius={skeletonBorderRadius} />
          ),
        )}
      </Flex>
    )
  }

  if (items.length === 0) return <>{emptyState ?? null}</>

  return (
    <Flex direction="column" gap="lg" {...rest}>
      <Flex direction="column" gap={rowGap} opacity={isDimmed ? 0.85 : 1}>
        {items.map((item, i) => (
          <Flex key={getItemKey ? getItemKey(item, i) : i} direction="column">
            {renderItem(item, i)}
          </Flex>
        ))}
      </Flex>
      {hasMore && onLoadMore && (
        <Flex justify="center">
          <Button variant="subtle" size="sm" onClick={onLoadMore} isLoading={isLoadingMore}>
            {loadMoreLabel}
          </Button>
        </Flex>
      )}
    </Flex>
  )
}
