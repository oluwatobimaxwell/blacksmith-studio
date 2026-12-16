import { useProjectDoc } from '@blacksmith/common/queries/project-docs'
import { useSprint } from '@blacksmith/common/queries/sprints'
import { useTaskDetail } from '@/api/hooks/tasks'
import { useStudioView } from '@/stores'
import { readArtifactKey } from '../../artifacts/utils/artifact-key'
import { workPageAt } from '../../tickets/utils/work-page-at'
import { tabPageOf } from '../utils/tab-keys'
import { tabField } from '../utils/tab-showing'

/** What a tab of a page open in more than one shows: an artifact's title and type, or a ticket's title, else the
 *  sprint's name the Tickets tab is on; each null while it shows a list, or before it is read. */
export function useTabShows(chatId: string, key: string): { title: string | null; type: string | null } {
  const page = tabPageOf(key)
  const view = {
    page: useStudioView(chatId, 'page'),
    tabViews: useStudioView(chatId, 'tabViews'),
    artifact: useStudioView(chatId, 'artifact'),
    ticket: useStudioView(chatId, 'ticket'),
    work: useStudioView(chatId, 'work'),
  }
  const artifactKey = page === 'artifacts' ? tabField(view, key, 'artifact') : ''
  const taskId = page === 'tickets' ? tabField(view, key, 'ticket') : ''
  const place = page === 'tickets' && !taskId ? workPageAt(tabField(view, key, 'work')) : null
  const doc = useProjectDoc(readArtifactKey(artifactKey)?.id)
  const ticket = useTaskDetail({ taskId: taskId || undefined })
  const sprint = useSprint(place?.kind === 'sprint' ? place.sprintId : undefined)
  if (artifactKey) return { title: doc.data?.title || null, type: doc.data?.format ?? null }
  if (taskId) return { title: ticket.data?.title || null, type: null }
  return { title: place?.kind === 'sprint' ? sprint.data?.name || null : null, type: null }
}
