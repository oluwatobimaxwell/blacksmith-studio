import { Flex, useLayerStyle } from '@blacksmith/ui-kit'
import { Lock } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import { TASK_LOCK } from '@blacksmith/common/utils'
import { BlockedChip } from './blocked-chip'
import { CardChip } from './card-chip'
import { PrChip } from './pr-chip'
import { ReviewChip } from './review-chip'
import { RoomChip } from './room-chip'
import { UrgentChip } from './urgent-chip'
import { WaitsOnChip } from './waits-on-chip'

interface TaskFooterInfoProps {
  task: Task
  isBlocked: boolean
}

export function TaskFooterInfo({ task, isBlocked }: TaskFooterInfoProps) {
  const footerStyle = useLayerStyle('boardCardFooter')
  return (
    <Flex
      align="center"
      gap="sm"
      color="ink.faint"
      fontSize="11px"
      fontFamily="mono"
      flexShrink={0}
      whiteSpace="nowrap"
      sx={footerStyle}
    >
      {isBlocked && <BlockedChip reason={task.blocked_reason} />}
      <UrgentChip isUrgent={task.expedite} />
      <RoomChip taskId={task.id} />
      <WaitsOnChip links={task.waits_on} />
      {task.is_locked && <CardChip icon={Lock} tone="ink.muted" label={TASK_LOCK.short} tooltip={TASK_LOCK.sentence} />}
      <PrChip task={task} />
      <ReviewChip result={task.latest_review_result} />
    </Flex>
  )
}
