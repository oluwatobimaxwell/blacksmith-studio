import type { ReactNode } from 'react'
import { Box, VStack } from '@chakra-ui/react'
import { DOT_GRID } from '../utils'

interface Props {
  /** What its screen shows. */
  screen: ReactNode
  children: ReactNode
  /** An open slot reads quieter than one at work. */
  isOpen?: boolean
  /** One this server will not run reads quieter still. */
  isHeld?: boolean
}

/** A sandbox drawn as a machine, flat on the page: a screen on a dotted ground above, and what it is below. */
export function MachineFrame({ screen, children, isOpen = false, isHeld = false }: Props) {
  return (
    <VStack
      align="stretch"
      spacing={0}
      h="full"
      border="1px"
      borderStyle={isHeld ? 'dashed' : 'solid'}
      borderColor="border.subtle"
      borderRadius="lg"
      overflow="hidden"
      opacity={isHeld ? 0.5 : isOpen ? 0.7 : 1}
    >
      <Box position="relative" h="88px" bg="surface.subtle" sx={DOT_GRID} display="grid" placeItems="center">
        {screen}
      </Box>
      <VStack align="stretch" spacing="2px" p="md" flex={1}>
        {children}
      </VStack>
    </VStack>
  )
}
