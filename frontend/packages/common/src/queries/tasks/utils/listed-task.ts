import type { QueryClient } from '@tanstack/react-query'
import type { Task, TaskDetail } from '@blacksmith/api'
import { tasksListQueryKeyPrefix } from '../use-tasks-list'

const NO_NEIGHBOURS: TaskDetail['neighbours'] = { previous: null, next: null }

/** The ticket as a list already read it, to show while its own read is on the way: the same fields, less the tickets
 *  either side of it, which only its own read names. */
export function listedTask(client: QueryClient, taskId: string): TaskDetail | undefined {
  for (const [, list] of client.getQueriesData<{ results: Task[] }>({ queryKey: tasksListQueryKeyPrefix() })) {
    const task = list?.results.find((listed) => listed.id === taskId)
    if (task) return { ...task, neighbours: NO_NEIGHBOURS }
  }
  return undefined
}
