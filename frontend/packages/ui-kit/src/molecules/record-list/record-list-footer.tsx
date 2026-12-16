import { Box, Flex, Spinner } from '@chakra-ui/react'
import { Button } from '../../atoms/button'
import { Text } from '../../atoms/text'
import { Pagination } from '../pagination'
import { useAutoLoad } from './use-auto-load'
import type { RecordPagingMode } from './use-record-paging'

export interface RecordListFooterProps {
  mode: RecordPagingMode
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
  loadMoreLabel: string
  /** "1–20 of 84", or null when the total isn't known. */
  rangeLabel: string | null
}

/** Whatever it takes to reach the rest of the list: numbered pages, a
 *  button, or nothing visible at all while scrolling fetches. */
export function RecordListFooter({
  mode,
  page,
  pageCount,
  onPageChange,
  hasMore,
  isLoadingMore,
  onLoadMore,
  loadMoreLabel,
  rangeLabel,
}: RecordListFooterProps) {
  const isScrolling = mode === 'scroll'
  const autoLoad = useAutoLoad(isScrolling && hasMore && !isLoadingMore, onLoadMore)

  if (mode === 'pages') {
    if (pageCount <= 1) return null
    return (
      <Flex align="center" justify="space-between" gap="md" wrap="wrap">
        {rangeLabel ? (
          <Text fontSize="12px" color="ink.muted">
            {rangeLabel}
          </Text>
        ) : (
          <Box />
        )}
        <Pagination currentPage={page} totalPages={pageCount} onPageChange={onPageChange} />
      </Flex>
    )
  }

  if (!hasMore) return null

  // Scrolling fetches on its own — except where the browser can't
  // tell us the list has been reached, which is where the button
  // stops the rest of the list being unreachable.
  if (isScrolling && autoLoad.isSupported) {
    return (
      <Flex ref={autoLoad.ref} justify="center" py="sm" aria-hidden={!isLoadingMore}>
        {isLoadingMore && <Spinner size="sm" color="ink.faint" />}
      </Flex>
    )
  }

  return (
    <Flex justify="center">
      <Button variant="subtle" size="sm" onClick={onLoadMore} isLoading={isLoadingMore}>
        {loadMoreLabel}
      </Button>
    </Flex>
  )
}
