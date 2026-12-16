import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Box, Flex } from '@chakra-ui/react'
import { Button } from '../../atoms/button'
import { Skeleton } from '../../atoms/skeleton'
import { Text } from '../../atoms/text'
import { RecordFrame, type RecordFrameProps } from './record-frame'

export interface RecordPanelProps {
  title: string
  /** The line under the title — a count, a state, a qualifier. */
  meta?: ReactNode
  /** Where the full surface lives, and what to call it. */
  linkTo?: string
  linkLabel?: string
  /** A control that belongs with the heading — a filter, a switch.
   *  Sits between the title and the link. */
  aside?: ReactNode
  /** Passed to the frame — a tinted border for a panel that is
   *  saying something is wrong. */
  frameProps?: RecordFrameProps
  isLoading?: boolean
  /** Rows to stand in while loading. Defaults to 3. */
  skeletonRows?: number
  /** What went wrong, if anything did. Shown in place of the rows,
   *  because an empty panel where a failure happened reads as an
   *  organisation with nobody in it. */
  errorMessage?: string | null
  /** Shown when the panel loaded and has nothing to show. */
  emptyText?: ReactNode
  isEmpty?: boolean
  /** Under the frame: whatever reaches the rest of the list — a
   *  `Pagination`, a "Load more". A panel whose rows are a page of
   *  something larger needs one, and the frame is not the place for
   *  it. */
  footer?: ReactNode
  children: ReactNode
}

/**
 * A block of a dashboard: a heading with its own count, an optional
 * way through to the full surface, and a framed body.
 *
 * It holds the three states a block can be in besides its content —
 * loading, failed, and empty — so every panel on a page answers them
 * the same way. A panel that renders nothing where a read failed
 * reads as an organisation with nobody in it.
 */
export function RecordPanel({
  title,
  meta,
  linkTo,
  linkLabel = 'View all',
  aside,
  frameProps,
  isLoading = false,
  skeletonRows = 3,
  errorMessage,
  emptyText,
  isEmpty = false,
  footer,
  children,
}: RecordPanelProps) {
  return (
    <Flex direction="column" gap="md">
      <Flex align="flex-end" justify="space-between" gap="md">
        <Box minW={0}>
          <Text as="h2" fontSize="15px" fontWeight="600" color="ink" lineHeight="1.2">
            {title}
          </Text>
          {meta && (
            <Text fontSize="12px" color="ink.muted" mt="2px" noOfLines={1}>
              {meta}
            </Text>
          )}
        </Box>
        {aside && <Box flexShrink={0}>{aside}</Box>}
        {linkTo && (
          <Button
            as={Link}
            to={linkTo}
            variant="ghost"
            size="sm"
            // The label's right edge lines up with the frame below it
            // rather than sitting a chip's padding short of it.
            mr="-14px"
            rightIcon={<ChevronRight size={13} aria-hidden />}
            flexShrink={0}
          >
            {linkLabel}
          </Button>
        )}
      </Flex>

      <RecordFrame {...frameProps}>
        {isLoading ? (
          Array.from({ length: skeletonRows }).map((_, i) => (
            <Flex key={i} align="center" gap="md" px="lg" py="md">
              <Skeleton h="26px" w="26px" borderRadius="full" />
              <Skeleton h="13px" w="46%" borderRadius="sm" />
            </Flex>
          ))
        ) : errorMessage ? (
          <PanelNote tone="danger">{errorMessage}</PanelNote>
        ) : isEmpty ? (
          <PanelNote>{emptyText}</PanelNote>
        ) : (
          children
        )}
      </RecordFrame>

      {footer && !isLoading && !errorMessage && footer}
    </Flex>
  )
}

function PanelNote({ children, tone }: { children: ReactNode; tone?: 'danger' }) {
  return (
    <Box px="lg" py="lg">
      <Text fontSize="13px" color={tone === 'danger' ? 'danger' : 'ink.muted'}>
        {children}
      </Text>
    </Box>
  )
}
