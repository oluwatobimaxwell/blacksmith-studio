'use client'

import { Box } from '@chakra-ui/react'
import { PAGE_LOAD_BAR_STYLE } from '@/lib/page-load'
import { usePageLoad } from './hooks/use-page-load'

/** A thin line across the top of the window while the next page loads. */
export function PageLoadBar() {
  const phase = usePageLoad()
  return (
    <Box position="fixed" top={0} left={0} right={0} h="2px" zIndex="banner" pointerEvents="none" aria-hidden>
      <Box h="full" bg="ink" {...PAGE_LOAD_BAR_STYLE[phase]} />
    </Box>
  )
}
