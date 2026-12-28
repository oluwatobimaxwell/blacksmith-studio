import { RecordList } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import type { TaskListMarked } from './task-list'
import { TaskListItem } from './task-list-item'

interface Props {
  tasks: Task[]
  onTaskClick?: (task: Task) => void
  marked?: TaskListMarked
}

/** Tasks a row each, on the page: a list's group, or a stage opened beside the flow. */
export function TaskRows({ tasks, onTaskClick, marked }: Props) {
  return (
    <RecordList
      items={tasks}
      getItemKey={(task) => task.id}
      renderItem={(task) => (
        <TaskListItem task={task} mark={marked?.ids.has(task.id) ? marked.label : undefined} onClick={onTaskClick} />
      )}
      isOnPage
    />
  )
}
