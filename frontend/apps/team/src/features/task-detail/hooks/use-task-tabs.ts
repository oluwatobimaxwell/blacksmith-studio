import { useCanvasAttachments } from '@/api/hooks/ai'
import { useFlowLifecycle } from '@/api/hooks/flow'
import { useLiveTaskActivity } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { useComments } from '@blacksmith/common'
import type { Task } from '@blacksmith/api'
import type { TaskFocus } from './use-task-page-state'
import { shownTaskTabs, taskTabKey } from '../utils/task-tab-key'

const NO_RUNS: never[] = []

/** What the ticket's tabs show: each one's count, read ahead so the strip has them before a tab is opened, which tabs
 *  the ticket has, the one open, and on Flow the stage runs the activity puts under their moves. */
export function useTaskTabs(task: Task, focus: TaskFocus, tests: number) {
  const { projectId, project } = useCurrentProject()
  const isFlow = project?.is_flow === true
  const lifecycle = useFlowLifecycle(projectId, task.id, isFlow)
  const activity = useLiveTaskActivity({ projectId, taskId: task.id })
  const views = useCanvasAttachments({ taskId: task.id })
  const comments = useComments({ subjectType: 'task', subjectId: task.id })

  const counts = {
    comments: comments.data?.count ?? 0,
    tests,
    activity: activity.data?.count ?? 0,
    views: views.data?.count ?? 0,
  }
  const shown = shownTaskTabs({ isFlow, status: task.status, tests, views: counts.views })
  return {
    counts,
    shown,
    activeKey: taskTabKey(focus, shown),
    stageRuns: isFlow ? lifecycle.runs : NO_RUNS,
  }
}
