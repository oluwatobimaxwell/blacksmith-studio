import { Hourglass } from 'lucide-react'
import { queuedLabel, queuedTooltip, useWaitsForRoom } from '@/features/flow'
import { CardChip } from './card-chip'

/** On a Flow board: the ticket waits in a stage's queue, or is done with its stage while the next is full. */
export function RoomChip({ taskId }: { taskId: string }) {
  const { queued, hinted } = useWaitsForRoom(taskId)
  if (queued) return <CardChip icon={Hourglass} tone="warning" label={queuedLabel(queued)} tooltip={queuedTooltip(queued)} />
  if (!hinted) return null
  return (
    <CardChip
      icon={Hourglass}
      tone="warning"
      label="Waiting for room"
      tooltip="It is done with this stage, and the next one is full. Move it on once a ticket there finishes."
    />
  )
}
