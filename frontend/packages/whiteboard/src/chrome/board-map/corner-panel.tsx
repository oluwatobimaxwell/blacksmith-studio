import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'

/** A small panel in the board's corner, drawn as the board's bars are. */
export function CornerPanel({ children }: { children: ReactNode }) {
  return (
    <Box
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border"
      borderRadius="lg"
      boxShadow="lg"
      p="4px"
      overflow="hidden"
      sx={{ backdropFilter: 'blur(10px)' }}
    >
      {children}
    </Box>
  )
}
