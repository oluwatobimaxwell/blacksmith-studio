import { Box, HStack, type StackProps } from '@chakra-ui/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buildPageRange } from './build-page-range'
import { PageButton } from './page-button'

export interface PaginationProps extends Omit<StackProps, 'children'> {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  /** Pages either side of the current one. Defaults to 1. */
  siblingCount?: number
}

/** A line of numbers, not a row of buttons: only the page you are on
 *  is filled in, and the arrows stay out of the way until wanted. */
export function Pagination({ currentPage, totalPages, onPageChange, siblingCount = 1, ...rest }: PaginationProps) {
  const pages = buildPageRange(currentPage, totalPages, siblingCount)
  const isFirst = currentPage <= 1
  const isLast = currentPage >= totalPages

  return (
    // A landmark, so somebody on a screen reader can find the pages
    // of a list without walking every button on the page.
    <HStack as="nav" aria-label="Pagination" spacing="2px" {...rest}>
      {/* A little air around the arrows: stepping one page and
          jumping to another are different moves. */}
      <Box mr="xs">
        <PageButton aria-label="Previous page" isDisabled={isFirst} onClick={() => onPageChange(currentPage - 1)}>
          <ChevronLeft size={15} strokeWidth={2} aria-hidden />
        </PageButton>
      </Box>

      {pages.map((item, i) =>
        item === 'ellipsis-left' || item === 'ellipsis-right' ? (
          <Box
            key={`${item}-${i}`}
            minW="20px"
            textAlign="center"
            color="ink.faint"
            fontSize="12.5px"
            lineHeight="1"
            userSelect="none"
            aria-hidden
          >
            …
          </Box>
        ) : (
          <PageButton
            key={item}
            isActive={item === currentPage}
            aria-current={item === currentPage ? 'page' : undefined}
            onClick={() => onPageChange(item)}
          >
            {item}
          </PageButton>
        ),
      )}

      <Box ml="xs">
        <PageButton aria-label="Next page" isDisabled={isLast} onClick={() => onPageChange(currentPage + 1)}>
          <ChevronRight size={15} strokeWidth={2} aria-hidden />
        </PageButton>
      </Box>
    </HStack>
  )
}
