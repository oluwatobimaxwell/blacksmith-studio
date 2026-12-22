import type { ReactNode } from 'react'
import { RecordList } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocRow } from './doc-row'

interface DocListProps {
  docs: ProjectDocument[]
  isLoading: boolean
  emptyState: ReactNode
  /** Draws the empty state inside the list's card. */
  isEmptyFramed?: boolean
  skeletonCount?: number
  /** On the page itself: roomy rows with no card or hairlines. */
  isOnPage?: boolean
}

/** The project's documents as one list: `RecordList` does the skeleton
 *  and empty-state plumbing, `DocRow` each row. */
export function DocList({
  docs,
  isLoading,
  emptyState,
  isEmptyFramed = true,
  skeletonCount = 4,
  isOnPage,
}: DocListProps) {
  return (
    <RecordList
      items={docs}
      getItemKey={(d) => d.id}
      renderItem={(doc) => <DocRow doc={doc} isOnPage={isOnPage} />}
      isLoading={isLoading}
      skeletonRows={skeletonCount}
      emptyState={emptyState}
      frameEmpty={isEmptyFramed}
      isFrameless={isOnPage}
    />
  )
}
