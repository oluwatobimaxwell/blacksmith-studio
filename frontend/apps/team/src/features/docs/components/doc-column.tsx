import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'

/** The column an artifact's words are read and written in. */
export function DocColumn({ children }: { children: ReactNode }) {
  return (
    <Box maxW="760px" w="full" mx="auto" px={{ base: 'lg', md: 'xxl' }} py={{ base: 'xl', md: 'xxl' }}>
      {children}
    </Box>
  )
}
