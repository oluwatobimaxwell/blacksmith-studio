import { Hourglass } from 'lucide-react'
import { useWaitsForRoom } from '@/features/flow'
import { CardChip } from './card-chip'

/** On a Flow board: the ticket is done with its stage and waits for a place in the next. */
export function RoomChip({ taskId }: { taskId: string }) {
  if (!useWaitsForRoom(taskId)) return null
  return (
    <CardChip
      icon={Hourglass}
      tone="warning"
      label="Waiting for room"
      tooltip="It is done with this stage, and the next one is full. It moves on once a ticket there finishes."
    />
  )
}
