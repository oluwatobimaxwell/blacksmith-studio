import { SimpleGrid } from '@chakra-ui/react'
import type { ReactNode } from 'react'

/** Apps as cards: one column on a phone, two on a tablet, three on a wide page. */
export function AppGrid({ children }: { children: ReactNode }) {
  return (
    <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} spacing="md">
      {children}
    </SimpleGrid>
  )
}
