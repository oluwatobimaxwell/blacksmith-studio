import { HStack, VStack } from '@chakra-ui/react'
import { Badge, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@/shared/utils'
import type { AuditLine } from '../../utils'

/** One thing the app did or that was done to it: what, on what, for whom, and when. */
export function AppActivityLine({ line }: { line: AuditLine }) {
  return (
    <HStack align="start" spacing="md" py="xs">
      <VStack align="stretch" spacing="2px" flex={1} minW={0}>
        <HStack spacing="xs" minW={0}>
          <Text fontSize="14px" fontWeight={500} color="ink" flexShrink={0}>
            {line.title}
          </Text>
          {line.target && (
            <Text variant="mono" fontSize="12.5px" color="ink.muted" noOfLines={1}>
              {line.target}
            </Text>
          )}
          {line.outcome && (
            <Badge intent={line.outcome.intent} size="sm">
              {line.outcome.label}
            </Badge>
          )}
        </HStack>
        {line.meta && (
          <Text fontSize="13px" color="ink.muted" noOfLines={1}>
            {line.meta}
          </Text>
        )}
      </VStack>
      <Text fontSize="12.5px" color="ink.faint" flexShrink={0} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatRelativeTime(line.at)}
      </Text>
    </HStack>
  )
}
