import { useMemo } from 'react'
import { ClipboardList } from 'lucide-react'
import { EmptyState } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TaskList } from '@/shared/components/task-list'
import { filterTasks, type BoardFilter } from '../../../hooks'
import { LIST_EMPTY_COPY } from '../../../utils'

interface TableViewProps {
  tasks: Task[]
  currentUserId: number | null
  activeFilter: BoardFilter
  onTaskClick?: (task: Task) => void
}

/**
 * The list view: the sprint's tasks, narrowed by the board's filter, under the board's lanes.
 *
 * No pagination. It paged at 15 rows, and a sprint that reaches 15
 * tasks is the outlier; scrolling a short list beats a control that is
 * almost never needed. Row order comes from the API — workflow-weighted
 * by status, then sparse-int `order`.
 */
export function TableView({ tasks, currentUserId, activeFilter, onTaskClick }: TableViewProps) {
  const rows = useMemo(() => filterTasks(tasks, activeFilter, currentUserId), [tasks, activeFilter, currentUserId])
  return (
    <TaskList
      tasks={rows}
      currentUserId={currentUserId}
      onTaskClick={onTaskClick}
      empty={
        <EmptyState
          icon={<ClipboardList size={28} aria-hidden />}
          title={LIST_EMPTY_COPY[activeFilter].title}
          description={LIST_EMPTY_COPY[activeFilter].description}
        />
      }
    />
  )
}
