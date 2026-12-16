import type { ReactNode } from 'react'
import { DataList } from '@blacksmith/ui-kit'
import type { ProjectNote } from '@/api/hooks/projects'
import { NoteListItem } from './note-list-item'

interface NotesListProps {
  notes: ProjectNote[]
  onNoteClick: (note: ProjectNote) => void
  /** Skip past the current filter with no matches. */
  emptyState?: ReactNode
  /** Show skeleton rows during the initial load. */
  isLoading?: boolean
  /** Dim every row — used by the resolved view to read as history
   *  rather than working surface. */
  isDimmed?: boolean
}

/** The notes list — the shared `DataList` handles skeletons + the
 *  empty state; each note renders as a slim `NoteListItem` row. Data
 *  fetching lives in the page hook. */
export function NotesList({ notes, onNoteClick, emptyState, isLoading = false, isDimmed = false }: NotesListProps) {
  return (
    <DataList
      items={notes}
      getItemKey={(note) => note.id}
      renderItem={(note) => <NoteListItem note={note} isDimmed={isDimmed} onClick={() => onNoteClick(note)} />}
      isLoading={isLoading}
      rowGap="sm"
      skeletonCount={4}
      skeletonHeight="64px"
      skeletonBorderRadius="lg"
      emptyState={emptyState}
    />
  )
}
