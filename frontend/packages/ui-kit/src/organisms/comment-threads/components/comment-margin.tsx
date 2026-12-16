import { Box } from '@chakra-ui/react'
import { useStackedTops } from '../hooks/use-stacked-tops'
import type { CommentMarginItem } from '../types'

const COMMENT_MARGIN_WIDTH = 268

interface CommentMarginProps {
  items: CommentMarginItem[]
  /** The card that sits level with its text whatever is above it. */
  activeKey: string | null
  right: string
}

/** The cards beside an artifact, each level with what it is about and none over another. Placed inside the scrolling
 *  view, `right` from its edge. */
export function CommentMargin({ items, activeKey, right }: CommentMarginProps) {
  const { tops, measure } = useStackedTops(items, activeKey)
  return (
    <Box position="absolute" top={0} right={right} w={`${COMMENT_MARGIN_WIDTH}px`} zIndex={3}>
      {items.map((item) => (
        <Box
          key={item.key}
          ref={measure(item.key)}
          position="absolute"
          left={0}
          right={0}
          style={{ transform: `translateY(${tops.get(item.key) ?? item.top}px)` }}
          transition="transform 220ms cubic-bezier(0.2, 0, 0, 1)"
          sx={{ '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}
        >
          {item.node}
        </Box>
      ))}
    </Box>
  )
}
