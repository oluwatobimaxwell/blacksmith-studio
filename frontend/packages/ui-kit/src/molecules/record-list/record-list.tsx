import type { Key, ReactNode } from 'react'
import { Box, Flex, type BoxProps } from '@chakra-ui/react'
import { Skeleton } from '../../atoms/skeleton'
import { RecordFrame } from './record-frame'
import { RecordListFooter } from './record-list-footer'
import { RowStack } from './row-stack'
import { useClientPaging, type RecordPagingMode } from './use-record-paging'

export interface RecordListProps<T> extends Omit<BoxProps, 'children' | 'title'> {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  /** Stable React key per row — falls back to the index. */
  getItemKey?: (item: T, index: number) => Key

  // ── Loading ───────────────────────────────────────────────────────
  isLoading?: boolean
  /** Placeholder rows during the first load. Defaults to 3. */
  skeletonRows?: number
  /** Draw a placeholder row yourself, when the default two-line shape
   *  is wrong for this list. */
  renderSkeleton?: (index: number) => ReactNode

  // ── Empty ─────────────────────────────────────────────────────────
  /** Shown inside the frame when there is nothing to list. Omit to
   *  render nothing at all. */
  emptyState?: ReactNode
  /** Draw the empty state inside the list's card. Off where the list
   *  sits under a tab rule and a card around "nothing" reads heavier
   *  than the content it stands in for. */
  frameEmpty?: boolean
  /** Rows on their own, with no card or hairlines: a list in a
   *  sidebar, where each row carries its own ground. */
  isFrameless?: boolean
  /** A page's own list: hairlines between its rows and no card. Its rows are `RecordRow`s with `isOnPage` too. */
  isOnPage?: boolean

  // ── Paging ────────────────────────────────────────────────────────
  /** How many rows at a time. Omit to show every row given. */
  pageSize?: number
  /** How the rest is reached. Defaults to numbered pages. */
  paging?: RecordPagingMode
  /** Total rows behind the list, for the "1–20 of 84" line. Defaults
   *  to what was passed in `items`. */
  total?: number

  // ── Paging, driven by the caller ──────────────────────────────────
  /** Passing `onPageChange` hands paging to the caller: `items` is
   *  rendered as given and these drive the control. */
  page?: number
  pageCount?: number
  onPageChange?: (page: number) => void
  /** Passing `onLoadMore` does the same for scrolling — the caller
   *  appends to `items` and says whether more remain. */
  hasMore?: boolean
  isLoadingMore?: boolean
  onLoadMore?: () => void
  loadMoreLabel?: string
}

/** "1–20 of 84". An en dash, because it is a range. */
function formatRange(from: number, to: number, total: number): string {
  return `${from}–${to} of ${total}`
}

/**
 * A run of records as one object: a framed list of hairline-separated
 * rows, long lists broken up by numbered pages, a button, or scrolling.
 *
 * Paging works one of two ways and the props say which. Give it every
 * row and a `pageSize` and it windows them itself. Give it
 * `onPageChange` or `onLoadMore` and it renders exactly the rows it
 * was handed, leaving the fetching to the caller.
 */
export function RecordList<T>({
  items,
  renderItem,
  getItemKey,
  isLoading = false,
  skeletonRows = 3,
  renderSkeleton,
  emptyState,
  frameEmpty = true,
  isFrameless = false,
  isOnPage = false,
  pageSize,
  paging = 'pages',
  total,
  page,
  pageCount,
  onPageChange,
  hasMore,
  isLoadingMore = false,
  onLoadMore,
  loadMoreLabel = 'Load more',
  ...rest
}: RecordListProps<T>) {
  const isCallerPaged = !!onPageChange
  const isCallerFed = !!onLoadMore
  const client = useClientPaging(items, isCallerPaged || isCallerFed ? undefined : pageSize, paging)

  const Frame = isFrameless ? RowStack : RecordFrame
  const frameProps = isOnPage ? { isOnPage, ...rest } : rest
  const rows = isCallerPaged || isCallerFed ? items : client.rows
  const knownTotal = total ?? items.length

  if (isLoading && items.length === 0) {
    return (
      <Frame {...frameProps}>
        {Array.from({ length: skeletonRows }).map((_, i) =>
          renderSkeleton ? (
            <Box key={i}>{renderSkeleton(i)}</Box>
          ) : (
            <Flex key={i} direction="column" gap="sm" px={isOnPage ? 0 : 'lg'} py="md">
              <Skeleton h="14px" w="40%" borderRadius="sm" />
              <Skeleton h="11px" w="24%" borderRadius="sm" />
            </Flex>
          ),
        )}
      </Frame>
    )
  }

  if (items.length === 0) {
    if (!emptyState) return null
    if (!frameEmpty || isFrameless || isOnPage) return <Box {...rest}>{emptyState}</Box>
    return <RecordFrame {...rest}>{emptyState}</RecordFrame>
  }

  const footerPage = isCallerPaged ? (page ?? 1) : client.page
  const footerPageCount = isCallerPaged ? (pageCount ?? 1) : client.pageCount
  const rangeFrom = isCallerPaged ? (footerPage - 1) * (pageSize ?? rows.length) + 1 : client.from
  const rangeTo = isCallerPaged ? rangeFrom + rows.length - 1 : client.to
  const showRange = isCallerPaged ? total !== undefined : true

  return (
    <Flex direction="column" gap="md">
      <Frame {...frameProps}>
        {rows.map((item, i) => (
          <Box key={getItemKey ? getItemKey(item, i) : i}>{renderItem(item, i)}</Box>
        ))}
      </Frame>
      <RecordListFooter
        mode={paging}
        page={footerPage}
        pageCount={footerPageCount}
        onPageChange={isCallerPaged ? onPageChange! : client.goToPage}
        hasMore={isCallerFed ? !!hasMore : client.hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={isCallerFed ? onLoadMore! : client.showMore}
        loadMoreLabel={loadMoreLabel}
        rangeLabel={showRange ? formatRange(rangeFrom, rangeTo, knownTotal) : null}
      />
    </Flex>
  )
}
