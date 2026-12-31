import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'

/** The page the project rail has open, scrolling on its own. */
export function ProjectPage({ children }: { children: ReactNode }) {
  return (
    <Box flex={1} minH={0} overflowY="auto">
      {children}
    </Box>
  )
}
