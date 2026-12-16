import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'

interface Props {
  children: ReactNode
  /** As wide as the content wants rather than a reading width: for a spreadsheet or a laid-out document. */
  isWide?: boolean
}

/** The paper a fetched file is read on, scrolling on its own, the same on a page or over the dark viewer. A wide one
 *  fills its space edge to edge, square. */
export function ViewerSheet({ children, isWide = false }: Props) {
  return (
    <Box
      bg="surface.paper"
      color="ink"
      borderRadius={isWide ? 0 : 'md'}
      boxShadow={isWide ? 'none' : '0 24px 48px rgba(0,0,0,0.45)'}
      maxW={isWide ? '100%' : { base: '95vw', md: '900px' }}
      maxH="100%"
      h={isWide ? '100%' : undefined}
      w="full"
      overflow="auto"
      px={isWide ? 0 : { base: 'md', md: 'lg' }}
      py={isWide ? 0 : { base: 'md', md: 'lg' }}
    >
      {children}
    </Box>
  )
}
