import type { TaskLink } from '@blacksmith/api'
import { taskTarget } from '@/api/hooks/chat'
import { useLiveSprint } from '@/api/ws-v2'
import { useTaskQaChecklist } from '@/shared/components/qa-checklist'
import { useCurrentProject } from '@/shared/hooks'
import { useTicketDrawer } from '@/shared/ticket-link'
import { useTaskActions } from './use-task-actions'
import { useTaskDetailPanel } from './use-task-detail-panel'
import { useTaskPage } from './use-task-page'
import { useTaskPageState } from './use-task-page-state'

/** Everything one ticket shows in the drawer it opens in: the ticket, its sprint
 *  (the one given, or its own once it has loaded), the tab its discussion is on, the test case open, its actions, its
 *  test cases, and where its linked tickets open. */
export function useTaskView(taskId: string | undefined) {
  const { projectId } = useCurrentProject()
  const drawer = useTicketDrawer()
  const page = useTaskPage({ taskId })
  const ownSprint = page.task?.sprint ?? undefined
  const sprint = useLiveSprint(projectId, ownSprint).data
  const { focus, setFocus } = useTaskPageState()
  const panel = useTaskDetailPanel()
  const actions = useTaskActions({ task: page.task })
  const tests = useTaskQaChecklist(taskTarget(page.task?.id ?? ''), { enabled: Boolean(page.task) })
  return {
    ...page,
    projectId,
    sprint,
    sprintId: ownSprint,
    focus,
    setFocus,
    panel,
    actions,
    tests,
    /** On a sprint that has ended the ticket is only read. */
    isReadOnly: sprint?.status === 'archived',
    /** A linked ticket opens in the drawer in this one's place. */
    linkHref: (link: TaskLink) => drawer.hrefOf(link.id),
  }
}

export type TaskView = ReturnType<typeof useTaskView>
