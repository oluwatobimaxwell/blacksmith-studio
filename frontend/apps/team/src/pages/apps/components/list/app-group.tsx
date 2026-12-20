import { SimpleGrid, VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Heading } from '@blacksmith/ui-kit'

/** A titled group of the workspace's apps, two to a row on a wide page. */
export function AppGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <VStack as="section" align="stretch" spacing="sm">
      <Heading size="sm">{title}</Heading>
      <SimpleGrid columns={{ base: 1, md: 2 }} spacingX="xxl" spacingY="xs">
        {children}
      </SimpleGrid>
    </VStack>
  )
}
