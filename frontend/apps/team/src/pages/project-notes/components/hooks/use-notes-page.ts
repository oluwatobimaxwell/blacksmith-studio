import { useMemo, useState } from 'react'
import type { Callbacks } from '@blacksmith/common/utils'
import {
  useCreateNote,
  useDeleteNote,
  useNotes,
  useNotesCounts,
  useReopenNote,
  useResolveNote,
  useUpdateNote,
  type ProjectNote,
} from '@/api/hooks/projects'

export type NotesFilter = 'unresolved' | 'resolved' | 'all'

export const DEFAULT_NOTES_FILTER: NotesFilter = 'unresolved'

export interface UseNotesPageResult {
  /** Currently selected filter — drives the backend list request. */
  filter: NotesFilter
  setFilter: (next: NotesFilter) => void
  /** Notes returned by the server for the active filter. */
  notes: ProjectNote[]
  /** Counts served by `/notes/counts/` — used for the segment
   *  badges. Stay in sync via shared mutation invalidations. */
  unresolvedCount: number
  resolvedCount: number
  /** No note at all, open or resolved: the page shows only its empty state. */
  isEmpty: boolean
  isLoading: boolean
  isCreating: boolean
  isUpdating: boolean
  isDeleting: boolean
  isResolving: boolean
  create: (input: { body: string; intent: string }, callbacks?: Callbacks<unknown>) => void
  update: (noteId: string, input: { body: string; intent: string }, callbacks?: Callbacks<unknown>) => void
  remove: (noteId: string, callbacks?: Callbacks<unknown>) => void
  /** Manual resolve/reopen. Reopen fails with a server 400 when the note was closed by a PR merge: the caller hears it
   *  in `onError`. */
  resolve: (noteId: string, callbacks?: Callbacks<unknown>) => void
  reopen: (noteId: string, callbacks?: Callbacks<unknown>) => void
}

interface UseNotesPageArgs {
  projectId: string
}

/**
 * Page-level orchestrator for project notes. Backend does the
 * unresolved / resolved split via the `resolved` query param, and a
 * sibling `/notes/counts/` endpoint feeds the segment badges — so
 * flipping the filter is a real request and the counts stay honest
 * even when the visible list is filtered.
 */
export function useNotesPage({ projectId }: UseNotesPageArgs): UseNotesPageResult {
  const [filter, setFilter] = useState<NotesFilter>(DEFAULT_NOTES_FILTER)
  const resolved = useMemo(() => filterToResolvedParam(filter), [filter])

  const list = useNotes({ projectId, resolved })
  const counts = useNotesCounts({ projectId })
  const create = useCreateNote()
  const update = useUpdateNote()
  const remove = useDeleteNote()
  const resolve = useResolveNote()
  const reopen = useReopenNote()

  const notes = list.data?.results ?? []

  return {
    filter,
    setFilter,
    notes,
    unresolvedCount: counts.data?.unresolved ?? 0,
    resolvedCount: counts.data?.resolved ?? 0,
    isEmpty:
      !list.isLoading && !counts.isLoading && (counts.data?.unresolved ?? 0) + (counts.data?.resolved ?? 0) === 0,
    isLoading: list.isLoading,
    isCreating: create.isPending,
    isUpdating: update.isPending,
    isDeleting: remove.isPending,
    isResolving: resolve.isPending || reopen.isPending,
    create: ({ body, intent }, callbacks) =>
      create.mutate({ body: { project_id: projectId, body, intent } as never }, callbacks),
    update: (noteId, { body, intent }, callbacks) =>
      update.mutate({ path: { id: noteId }, body: { body, intent } as never }, callbacks),
    remove: (noteId, callbacks) => remove.mutate({ path: { id: noteId } }, callbacks),
    resolve: (noteId, callbacks) => resolve.mutate({ path: { id: noteId } }, callbacks),
    reopen: (noteId, callbacks) => reopen.mutate({ path: { id: noteId } }, callbacks),
  }
}

function filterToResolvedParam(filter: NotesFilter): boolean | undefined {
  if (filter === 'resolved') return true
  if (filter === 'unresolved') return false
  return undefined
}
