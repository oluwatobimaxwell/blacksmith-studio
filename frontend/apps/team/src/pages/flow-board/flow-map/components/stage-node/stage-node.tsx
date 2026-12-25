import { memo } from 'react'
import type { NodeProps } from '@xyflow/react'
import { Box } from '@chakra-ui/react'
import { useStageWorking } from '@/stores'
import { STAGE_WIDTH, type StageMapNode } from '../../utils'
import { StageHandles } from './stage-handles'
import { StageNodeHead } from './stage-node-head'
import { StageTickets } from './stage-tickets'

/** A stage of the flow: its name and count, its tickets, lit while one of its actions runs; a click lists them all
 *  beside the flow. */
export const StageNode = memo(function StageNode({ data }: NodeProps<StageMapNode>) {
  const { stage, tasks, isFocused, onOpen } = data
  const isWorking = useStageWorking(stage.stage)
  return (
    <Box
      w={`${STAGE_WIDTH}px`}
      bg="surface.paper"
      borderWidth="1px"
      borderColor={isWorking ? 'accent' : isFocused ? 'ink.muted' : 'border'}
      borderRadius="md"
      boxShadow={isWorking ? 'ring' : undefined}
      transition="border-color 0.3s, box-shadow 0.3s"
    >
      <StageHandles />
      <StageNodeHead stage={stage} />
      <StageTickets stage={stage.stage} tasks={tasks} onOpen={onOpen} />
    </Box>
  )
})
