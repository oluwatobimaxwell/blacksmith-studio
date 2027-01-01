import { CircleAlert } from 'lucide-react'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { ServerReading } from '../../utils/server-readings'
import { serverReadingTone } from '../../utils/server-reading-tone'

/** One server, as a row of its card: how it stands, what deploys there, its usage, and each problem marked. */
export function ServerReadingRow({ reading }: { reading: ServerReading }) {
  return (
    <Flex direction="column" gap="4px" py="2px">
      <Flex align="center" gap="sm" minW={0}>
        <LiveDot intent={serverReadingTone(reading)} size="sm" />
        <Text as="span" fontSize="13px" color="ink" noOfLines={1} minW={0}>
          {reading.name}
        </Text>
        {reading.kinds.length > 0 && (
          <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
            {reading.kinds.join(' · ').toLowerCase()}
          </Text>
        )}
        <Text as="span" ml="auto" pl="md" fontSize="12px" color="ink.faint" flexShrink={0}>
          {reading.state} · runner {reading.runner}
        </Text>
      </Flex>
      {reading.usage && (
        <Text fontSize="12.5px" color="ink.muted" pl="18px">
          {reading.usage}
        </Text>
      )}
      {reading.problems.map((problem) => (
        <Flex key={problem} align="flex-start" gap="xs" pl="18px" color="danger">
          <CircleAlert size={12} aria-hidden style={{ marginTop: 3, flexShrink: 0 }} />
          <Text fontSize="12.5px" color="inherit" lineHeight="1.5">
            {problem}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}
