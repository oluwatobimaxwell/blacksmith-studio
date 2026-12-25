import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import type { FlowStageCount } from '@blacksmith/api'
import { Spinner, Text, Tooltip } from '@blacksmith/ui-kit'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import { useStageWorking } from '@/stores'
import { FlowStageLimit } from '../../../components/flow-stage-limit'

interface Props {
  stage: FlowStageCount
  /** After the count, such as a button to close the stage where it is opened. */
  trailing?: ReactNode
}

/** A stage's name, a spinner while one of its actions runs, and its count against its limit, or its count. */
export function StageNodeHead({ stage, trailing }: Props) {
  const meta = TASK_STATUS_META[stage.stage]
  const isWorking = useStageWorking(stage.stage)
  return (
    <HStack spacing="sm" px="md" pt="sm" pb="xs">
      <TaskStatusIcon status={stage.stage} size={14} />
      <Tooltip label={meta.meaning} placement="top" openDelay={300}>
        <Text as="span" fontSize="14px" fontWeight={600} color="ink" flex={1} noOfLines={1}>
          {meta.label}
        </Text>
      </Tooltip>
      {isWorking && <Spinner size="xs" color="accent" aria-label={`${meta.label} is running`} />}
      {stage.limit ? (
        <FlowStageLimit count={stage.count} limit={stage.limit} isFull={stage.full} />
      ) : (
        <Text as="span" fontSize="12px" fontFamily="mono" color="ink.faint" px="xs">
          {stage.count}
        </Text>
      )}
      {trailing}
    </HStack>
  )
}
