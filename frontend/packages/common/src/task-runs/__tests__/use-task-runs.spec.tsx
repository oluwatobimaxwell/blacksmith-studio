import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { Agent, Task } from '@blacksmith/api'
import type { ActiveRun } from '../../queries/tasks'
import { TaskRunsProvider, type TaskRunsSource } from '../task-runs-context'
import { useTaskRuns } from '../use-task-runs'

const RUN = { taskId: 't-2', state: 'running', agentSlug: 'tunde' } as ActiveRun
const SOURCE: TaskRunsSource = {
  runs: { onTask: (taskId) => (taskId === RUN.taskId ? RUN : null) },
  teammates: [{ slug: 'tunde', name: 'Tunde' } as Agent],
}

const withRuns = ({ children }: { children: ReactNode }) => (
  <TaskRunsProvider value={SOURCE}>{children}</TaskRunsProvider>
)

describe('useTaskRuns', () => {
  const tasks = [{ id: 't-1' }, { id: 't-2' }] as Task[]

  it('should pair each task with the teammate working on it', () => {
    const { result } = renderHook(() => useTaskRuns(tasks), { wrapper: withRuns })

    expect(result.current.map((row) => [row.task.id, row.teammate?.name ?? null])).toEqual([
      ['t-1', null],
      ['t-2', 'Tunde'],
    ])
  })

  it("should read every task as nobody's work where no runs are provided", () => {
    const { result } = renderHook(() => useTaskRuns(tasks))

    expect(result.current.every((row) => row.run === null && row.teammate === null)).toBe(true)
  })
})
