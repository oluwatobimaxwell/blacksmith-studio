import { memo } from 'react'
import { Panel } from '@xyflow/react'
import { Box, Flex } from '@chakra-ui/react'
import { X } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import { IconButton } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import { TaskRows } from '@/shared/components/task-list'
import type { FlowColumn } from '../../../utils'
import { StageEmptyLine } from '../stage-empty-line'
import { StageNodeHead } from '../stage-node'

interface Props {
  column: FlowColumn
  onOpen: (task: Task) => void
  onClose: () => void
}

/** A stage opened beside the flow: its head as on the flow, then every ticket in it, a row each, opened with a click. */
export const StagePanel = memo(function StagePanel({ column, onOpen, onClose }: Props) {
  const { stage, tasks } = column
  return (
    <Panel position="top-right">
      <Flex
        direction="column"
        w="340px"
        maxH="min(520px, 70vh)"
        bg="surface.paper"
        borderWidth="1px"
        borderColor="border"
        borderRadius="lg"
        overflow="hidden"
        className="nowheel"
      >
        <Box borderBottomWidth="1px" borderColor="border" pb="xs">
          <StageNodeHead
            stage={stage}
            trailing={
              <IconButton
                aria-label={`Close ${TASK_STATUS_META[stage.stage].label}`}
                icon={<X size={14} aria-hidden />}
                size="xs"
                variant="ghost"
                onClick={onClose}
              />
            }
          />
        </Box>
        <Box overflowY="auto" px="xs" pt="sm">
          {tasks.length === 0 ? (
            <StageEmptyLine stage={stage.stage} />
          ) : (
            <TaskRows tasks={tasks} onTaskClick={onOpen} />
          )}
        </Box>
      </Flex>
    </Panel>
  )
})
