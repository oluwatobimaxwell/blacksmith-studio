import { createContext, useContext, type ReactNode } from 'react'
import type { Agent } from '@blacksmith/api'
import type { ActiveRun } from '../queries/tasks'

/**
 * Where the project's runs come from, for a surface that puts a task
 * beside whoever is working on it. An app whose teammates run tickets
 * provides it; without it every task reads as nobody's work.
 */
export interface TaskRunsSource {
  runs: { onTask(taskId: string): ActiveRun | null }
  /** The team, for putting a face on a run's slug. */
  teammates: Agent[]
}

const TaskRunsContext = createContext<TaskRunsSource | null>(null)

export function TaskRunsProvider({ value, children }: { value: TaskRunsSource; children: ReactNode }) {
  return <TaskRunsContext.Provider value={value}>{children}</TaskRunsContext.Provider>
}

export function useTaskRunsSource(): TaskRunsSource | null {
  return useContext(TaskRunsContext)
}
