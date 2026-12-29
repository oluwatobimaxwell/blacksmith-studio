import type { Sprint, Task } from '@blacksmith/api'
import { useDisclosure } from '@blacksmith/ui-kit'
import { usePlace } from '@blacksmith/common/place'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject, useStableCallback } from '@/shared/hooks'
import { useTicketDrawer } from '@/shared/ticket-link'
import { useSprintArchivePrompt } from './use-sprint-archive-prompt'
import { useSprintCompletionPrompt } from './use-sprint-completion-prompt'
import { useSprintDeletePrompt } from './use-sprint-delete-prompt'
import { useSprintBoard } from './use-sprint-board'
import { useSprintStartPrompt } from './use-sprint-start-prompt'
import { useSprintView } from './use-sprint-view'

interface Options {
  sprint: Sprint
  onDeleted?: () => void
}

/** Everything one sprint's surfaces need: which one is showing, the work and how it is narrowed, the prompts that move
 *  it on, and the ways into a task and into the sprint's plan, wherever it is open. */
export type SprintWorkspace = ReturnType<typeof useSprintWorkspace>

export function useSprintWorkspace({ sprint, onDeleted }: Options) {
  const { go } = usePlace()
  const p = useBuildPath()
  const { view, setView, layout, setLayout } = useSprintView()
  const board = useSprintBoard({ sprintId: sprint.id })
  const completion = useSprintCompletionPrompt({ sprint })
  const start = useSprintStartPrompt({ sprint })
  const remove = useSprintDeletePrompt({ sprint, onDeleted: onDeleted ?? (() => go(p.build(Path.Sprints))) })
  const archive = useSprintArchivePrompt({ sprint })
  const setAside = useDisclosure()
  const brief = useDisclosure()
  const drawer = useTicketDrawer()
  const openTask = useStableCallback((task: Task) => drawer.open(task.id))
  const openPlan = () => go(p.build(Path.SprintStudio, { sprintId: sprint.id }))
  const { project } = useCurrentProject()
  /** Only for someone who manages the project's sprints, and not on an archived sprint. */
  const addTask =
    project?.can_manage_sprints && sprint.status !== 'archived'
      ? () => go(p.build(Path.TaskNew, { sprintId: sprint.id }))
      : undefined

  return {
    view,
    setView,
    layout,
    setLayout,
    board,
    completion,
    start,
    remove,
    archive,
    setAside,
    brief,
    openTask,
    openPlan,
    addTask,
  }
}
