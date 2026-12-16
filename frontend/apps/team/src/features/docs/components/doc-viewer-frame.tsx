import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'

/** A doc read under the bar: written text scrolls in it, and a file runs to the very bottom. */
export function DocViewerFrame({ children }: { children: ReactNode }) {
  return (
    <Box flex={1} minH={0} overflowY="auto" display="flex" flexDirection="column">
      {children}
    </Box>
  )
}
