import { ScrollText } from 'lucide-react'
import { PickHeader, Text } from '@blacksmith/ui-kit'
import type { LogSelection } from './use-log-selection'

/** What the box under picked log lines is about, above it: the lines, the log they are from, and the way out. */
export function LogPickHeader({ selection }: { selection: LogSelection }) {
  return (
    <PickHeader
      icon={<ScrollText size={15} aria-hidden />}
      title={`Ask about ${selection.range}`}
      tag={
        <Text as="span" fontSize="11.5px" color="ink.muted" noOfLines={1} minW={0}>
          {selection.title}
        </Text>
      }
      closeLabel="Let the lines go"
      onClose={selection.close}
    />
  )
}
