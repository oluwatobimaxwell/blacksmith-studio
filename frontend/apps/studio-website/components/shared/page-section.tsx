'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { SECTION_SCROLL_MARGIN } from '@/lib/layout'

/** One part of a page's column, ruled off from the part above it, unless it opens the page. */
export function PageSection({ children, ...rest }: BoxProps) {
  return (
    <Box
      as="section"
      py={{ base: 'xxl', md: 'xxxl' }}
      borderTopWidth="1px"
      borderColor="border.subtle"
      scrollMarginTop={SECTION_SCROLL_MARGIN}
      sx={{ '&:first-of-type': { borderTopWidth: 0 } }}
      {...rest}
    >
      {children}
    </Box>
  )
}
