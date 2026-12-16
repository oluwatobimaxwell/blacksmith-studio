import { forwardRef, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { COMMENT_CARD_WIDTH } from '../utils/card-place'

/** A comment card held over an artifact at a point in its view. */
export const FloatingCommentCard = forwardRef<HTMLDivElement, { left: number; top: number; children: ReactNode }>(
  function FloatingCommentCard({ left, top, children }, ref) {
    return (
      <Box
        ref={ref}
        position="absolute"
        left={`${left}px`}
        top={`${top}px`}
        w={`${COMMENT_CARD_WIDTH}px`}
        pointerEvents="auto"
        zIndex={2}
      >
        {children}
      </Box>
    )
  },
)
