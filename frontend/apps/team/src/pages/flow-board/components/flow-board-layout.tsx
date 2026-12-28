import type { Task } from '@blacksmith/api'
import { FlowMapView } from '../flow-map'
import type { FlowColumn, FlowView } from '../utils'
import { FlowColumnsView } from './flow-columns-view'
import { FlowListView } from './flow-list-view'

interface Props {
  layout: FlowView
  projectId: string
  columns: FlowColumn[]
  tasks: Task[]
  currentUserId: number | null
  onTaskClick: (task: Task) => void
}

/** The board's tickets laid out the way the page shows them: the columns, the list, or the flow. */
export function FlowBoardLayout({ layout, projectId, columns, tasks, currentUserId, onTaskClick }: Props) {
  if (layout === 'table') return <FlowListView columns={columns} onTaskClick={onTaskClick} />
  if (layout === 'flow') return <FlowMapView projectId={projectId} columns={columns} onTaskClick={onTaskClick} />
  return (
    <FlowColumnsView
      projectId={projectId}
      columns={columns}
      tasks={tasks}
      currentUserId={currentUserId}
      onTaskClick={onTaskClick}
    />
  )
}
