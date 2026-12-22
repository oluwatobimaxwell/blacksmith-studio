import type { ReactNode } from 'react'
import { SimpleGrid } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DOC_GRID_LAYOUT, PAGE_DOC_GRID_LAYOUT } from '../../utils'
import { DocCard } from './doc-card'

interface Props {
  docs: ProjectDocument[]
  isLoading: boolean
  emptyState: ReactNode
  skeletonCount?: number
  /** Flat cards that show the start of what is written in each. */
  isOnPage?: boolean
}

/** The project's documents as cards, for finding a file by how it looks. */
export function DocGrid({ docs, isLoading, emptyState, skeletonCount = 6, isOnPage }: Props) {
  if (!isLoading && docs.length === 0) return <>{emptyState}</>
  return (
    <SimpleGrid {...(isOnPage ? PAGE_DOC_GRID_LAYOUT : DOC_GRID_LAYOUT)}>
      {isLoading
        ? Array.from({ length: skeletonCount }, (_, index) => (
            <Skeleton key={index} h={{ base: '150px', md: '190px' }} borderRadius="xl" />
          ))
        : docs.map((doc) => <DocCard key={doc.id} doc={doc} isOnPage={isOnPage} />)}
    </SimpleGrid>
  )
}
