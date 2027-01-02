import { ClipboardList } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { EmptyState } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import type { Task } from '@blacksmith/api'
import { TaskListGroup } from '@/shared/components/task-list'
import { stagesWithTickets, type FlowColumn } from '../utils'
import { FlowStageLimit } from './flow-stage-limit'

interface FlowListViewProps {
  columns: FlowColumn[]
  onTaskClick: (task: Task) => void
}

/** The board as a list: each stage with tickets in it a folding group, in the order work moves, its count against its
 *  limit beside it, a row per ticket. */
export function FlowListView({ columns, onTaskClick }: FlowListViewProps) {
  const shown = stagesWithTickets(columns)
  if (shown.length === 0)
    return (
      <EmptyState
        icon={<ClipboardList size={28} aria-hidden />}
        title="No tickets yet"
        description="New tickets start in Backlog."
      />
    )
  return (
    <Flex direction="column" gap="lg">
      {shown.map(({ stage, tasks, waiting }) => (
        <TaskListGroup
          key={stage.stage}
          status={stage.stage}
          label={TASK_STATUS_META[stage.stage].label}
          tasks={tasks}
          count={
            stage.limit ? (
              <FlowStageLimit count={stage.count} limit={stage.limit} isFull={stage.full} waiting={waiting} />
            ) : undefined
          }
          onTaskClick={onTaskClick}
        />
      ))}
    </Flex>
  )
}
