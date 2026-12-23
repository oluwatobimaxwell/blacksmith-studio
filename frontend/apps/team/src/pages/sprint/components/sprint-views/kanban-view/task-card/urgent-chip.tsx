import { Zap } from 'lucide-react'
import { CardChip } from './card-chip'

/** A Flow ticket marked urgent. Nothing for any other. */
export function UrgentChip({ isUrgent }: { isUrgent: boolean }) {
  if (!isUrgent) return null
  return (
    <CardChip
      icon={Zap}
      tone="warning"
      label="Urgent"
      tooltip="It goes into any stage over the limit and is worked first. It still passes every check."
      isActionable
    />
  )
}
