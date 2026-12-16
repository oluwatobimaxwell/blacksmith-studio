import { RecordRow, Text } from '@blacksmith/ui-kit'
import type { UsageHistoryEvent } from '@blacksmith/api'
import { formatShortDateTime } from '../../utils/format'

interface Props {
  event: UsageHistoryEvent
  /** Opens the call's detail. */
  onOpen: () => void
}

/** One AI call: what it was, when, who it was for, and what it cost. */
export function UsageEventRow({ event, onOpen }: Props) {
  const context = [formatShortDateTime(event.created_at), event.member_name, event.project_name]
    .filter(Boolean)
    .join(' · ')

  return (
    <RecordRow
      title={event.label}
      subtitle={context}
      onClick={onOpen}
      aria-label={`${event.label}, ${event.credits_charged.toLocaleString()} credits`}
      end={
        // The number carries no symbol, so it says what it counts.
        <Text fontSize="14px" fontFamily="mono" color="ink" fontWeight="500">
          {event.credits_charged.toLocaleString()}
          <Text as="span" fontSize="11.5px" color="ink.faint" ml="xs">
            credits
          </Text>
        </Text>
      }
    />
  )
}
