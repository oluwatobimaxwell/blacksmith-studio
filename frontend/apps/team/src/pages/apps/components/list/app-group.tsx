import { SimpleGrid, type SimpleGridProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { FoldingGroup } from '@blacksmith/common/folding-group'

interface Props {
  title: string
  children: ReactNode
  /** How many to a row; two on a wide page by default. */
  columns?: SimpleGridProps['columns']
}

/** A group of the workspace's apps under a folding heading, two to a row. */
export function AppGroup({ title, children, columns = { base: 1, md: 2 } }: Props) {
  return (
    <FoldingGroup label={title} isOnPage>
      <SimpleGrid columns={columns} spacing="md" pt="xs">
        {children}
      </SimpleGrid>
    </FoldingGroup>
  )
}
