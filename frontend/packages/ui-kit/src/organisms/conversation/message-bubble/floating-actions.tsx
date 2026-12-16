import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'

/** A message's actions, floated over its top-right corner on hover, so
 *  they take no width from the text when hidden. */
export function FloatingActions({ isVisible, children }: { isVisible: boolean; children: ReactNode }) {
  return (
    <HStack
      position="absolute"
      top="-14px"
      right="10px"
      zIndex={1}
      gap="0px"
      px="2px"
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
      boxShadow="sm"
      opacity={isVisible ? 1 : 0}
      pointerEvents={isVisible ? 'auto' : 'none'}
      transition="opacity 0.12s ease"
    >
      {children}
    </HStack>
  )
}
