import { Plus, StickyNote } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, EmptyState, Skeleton } from '@blacksmith/ui-kit'
import { PageEmpty } from '@blacksmith/common/page-empty'
import type { ProjectNote } from '@/api/hooks/projects'
import { NotesFilter } from './notes-filter'
import { NotesList } from './notes-list'
import type { useNotesPage } from './hooks/use-notes-page'

interface NotesBodyProps {
  filter: ReturnType<typeof useNotesPage>['filter']
  setFilter: ReturnType<typeof useNotesPage>['setFilter']
  isLoading: boolean
  /** No note at all: the page is its empty state. */
  isEmpty: boolean
  notes: ProjectNote[]
  unresolvedCount: number
  resolvedCount: number
  onNoteClick: (note: ProjectNote) => void
  onAdd: () => void
}

/**
 * The notes surface below the page header. Three states, in order:
 *   - loading → skeleton rows;
 *   - no notes at all → the capture-first empty state;
 *   - otherwise → the filter segments + the notes list (which renders
 *     its own per-filter empty state when the current filter has no
 *     matches).
 */
export function NotesBody({
  filter,
  setFilter,
  isLoading,
  isEmpty,
  notes,
  unresolvedCount,
  resolvedCount,
  onNoteClick,
  onAdd,
}: NotesBodyProps) {
  if (isLoading) {
    return (
      <>
        <Skeleton h="132px" borderRadius="lg" mb="md" />
        <Skeleton h="132px" borderRadius="lg" />
      </>
    )
  }
  if (isEmpty) {
    return (
      <PageEmpty
        icon={<StickyNote />}
        title="Nothing captured yet"
        description="What did you notice while working? Bugs to fix, refactors you'd like to do, questions worth asking: they become the next sprint's priors."
        action={
          <Button variant="primary" leftIcon={<Plus size={14} aria-hidden />} onClick={onAdd}>
            Add a note
          </Button>
        }
      />
    )
  }
  return (
    <>
      <Box>
        <NotesFilter
          value={filter}
          onChange={setFilter}
          unresolvedCount={unresolvedCount}
          resolvedCount={resolvedCount}
        />
      </Box>
      <NotesList
        notes={notes}
        onNoteClick={onNoteClick}
        isDimmed={filter === 'resolved'}
        emptyState={
          <EmptyState
            title={filter === 'resolved' ? 'Nothing resolved yet' : 'Nothing to show here'}
            description={
              filter === 'resolved'
                ? 'Notes show up here once the task they motivated lands a merged PR.'
                : 'No notes match the current filter.'
            }
          />
        }
      />
    </>
  )
}
