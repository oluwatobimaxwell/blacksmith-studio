import { useMemo, type ReactNode } from 'react'
import type { TaskHref } from '@blacksmith/common/review-drawer'
import { TaskRunsProvider } from '@blacksmith/common/task-runs'
import { useCurrentProject } from '@/shared/hooks'
import { RunDrawer } from './run-drawer'
import { RunDrawerContext } from './run-drawer-context'
import { useWork } from './use-work'

interface Props {
  projectId: string
  taskHref: TaskHref
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  children: ReactNode
}

/** The drawer and what it lists, inside the reviews it reads from. */
export function WorkScope({ projectId, taskHref, isOpen, onOpen, onClose, children }: Props) {
  const { runs, work, teammates, isLoading } = useWork(projectId)
  const { project } = useCurrentProject()

  const value = useMemo(
    () => ({ runs, work, teammates, isLoading, open: onOpen }),
    [runs, work, teammates, isLoading, onOpen],
  )

  return (
    <RunDrawerContext.Provider value={value}>
      <TaskRunsProvider value={value}>{children}</TaskRunsProvider>
      <RunDrawer
        isOpen={isOpen}
        onClose={onClose}
        work={work}
        projectId={projectId}
        repoFullName={project?.repo_full_name}
        taskHref={taskHref}
      />
    </RunDrawerContext.Provider>
  )
}
