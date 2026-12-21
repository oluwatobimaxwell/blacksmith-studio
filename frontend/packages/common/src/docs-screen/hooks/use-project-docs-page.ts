import pluralize from 'pluralize'
import { useMemo } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useDocLibrary } from '../../queries/project-docs'
import { upcomingDocs } from '../utils'
import { useDocWords } from '../words'

interface UseProjectDocsPageArgs {
  projectId: string | undefined
  /** Only what the reader has not read. */
  onlyUnread?: boolean
  /** Only this type. */
  type?: string
}

export interface UseProjectDocsPageResult {
  /** What the reader can use now. */
  docs: ProjectDocument[]
  /** A later sprint's reading, waiting for that sprint to start. */
  upcoming: ProjectDocument[]
  unreadCount: number
  /** Header subtitle — derived so the page orchestrator stays thin. */
  description: string
  isLoading: boolean
  /** Loaded, with nothing out to read: the page shows its empty state. */
  isEmpty: boolean
  errorMessage: string | null
}

const DEFAULT_DESCRIPTION =
  'The project narrative — written by your EM and PM, read by you and ' + 'any agent that needs to ground itself.'

/** Every doc the project has, from one read, and the small header-copy derivation. The list page reads `docs` straight
 *  into `DocList`; the detail page fetches its own row via `useActiveDoc`. */
export function useProjectDocsPage({
  projectId,
  onlyUnread = false,
  type,
}: UseProjectDocsPageArgs): UseProjectDocsPageResult {
  const library = useDocLibrary(projectId)
  const words = useDocWords()

  const all = useMemo(() => library.data?.documents ?? [], [library.data])
  const docs = useMemo(
    () => all.filter((d) => !d.is_upcoming && (!onlyUnread || !d.is_read) && (!type || d.format === type)),
    [all, onlyUnread, type],
  )
  const upcoming = useMemo(() => upcomingDocs(all), [all])
  const unreadCount = useMemo(() => docs.filter((d) => !d.is_read).length, [docs])

  const description =
    unreadCount === 0
      ? DEFAULT_DESCRIPTION
      : `${pluralize(words.doc, unreadCount, true)} updated since you last looked.`

  return {
    docs,
    upcoming,
    unreadCount,
    description,
    isLoading: library.isLoading,
    isEmpty: !library.isLoading && docs.length === 0,
    errorMessage: library.errorMessage ?? null,
  }
}
