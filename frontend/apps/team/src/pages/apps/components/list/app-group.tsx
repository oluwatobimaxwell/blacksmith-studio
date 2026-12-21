import { SimpleGrid, VStack, type SimpleGridProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Heading } from '@blacksmith/ui-kit'

interface Props {
  title: string
  children: ReactNode
  /** How many to a row; two on a wide page by default. */
  columns?: SimpleGridProps['columns']
}

/** A titled group of the workspace's apps. */
export function AppGroup({ title, children, columns = { base: 1, md: 2 } }: Props) {
  return (
    <VStack as="section" align="stretch" spacing="sm">
      <Heading size="sm">{title}</Heading>
      <SimpleGrid columns={columns} spacingX="xxl" spacingY="xs">
        {children}
      </SimpleGrid>
    </VStack>
  )
}
