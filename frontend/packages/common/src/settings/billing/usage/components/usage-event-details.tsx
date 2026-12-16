import type { ReactNode } from 'react'
import { DescriptionList, Text } from '@blacksmith/ui-kit'
import type { DescriptionListItem } from '@blacksmith/ui-kit'
import type { UsageHistoryEvent } from '@blacksmith/api'

interface Props {
  event: UsageHistoryEvent
}

/** What the call was, and what it read and wrote to get there. */
export function UsageEventDetails({ event }: Props) {
  const items: DescriptionListItem[] = [
    { label: 'Member', value: event.member_name ?? 'System' },
    { label: 'Project', value: event.project_name ?? 'None' },
    { label: 'Tokens in', value: event.input_tokens.toLocaleString() },
    { label: 'Tokens out', value: event.output_tokens.toLocaleString() },
  ]

  // Only where the call actually reused or wrote a cache. A row of
  // zeroes reads as something having gone wrong rather than as
  // something not having happened.
  if (event.cached_input_tokens > 0) {
    items.push({
      label: 'Read from cache',
      value: event.cached_input_tokens.toLocaleString(),
    })
  }
  if (event.cache_creation_input_tokens > 0) {
    items.push({
      label: 'Written to cache',
      value: event.cache_creation_input_tokens.toLocaleString(),
    })
  }

  items.push({ label: 'Event ID', value: <Mono>{event.id}</Mono> })

  return <DescriptionList items={items} labelWidth="150px" divider />
}

/** Identifiers get the mono face and are allowed to break: they are
 *  copied out and quoted, not read as words. */
function Mono({ children }: { children: ReactNode }) {
  return (
    <Text as="span" fontFamily="mono" fontSize="12.5px" color="ink" sx={{ wordBreak: 'break-all' }}>
      {children}
    </Text>
  )
}
