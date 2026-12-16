import pluralize from 'pluralize'
import { HStack } from '@chakra-ui/react'
import { LiveDot, Text } from '@blacksmith/ui-kit'
import type { RuntimeViewModel } from '../hooks/use-runtime-view'

/** Under a running deploy's logs: whether they still come, and how many there are or how many match. */
export function RuntimeLogsStatus({ view }: { view: RuntimeViewModel }) {
  return (
    <HStack spacing="md" px={{ base: 'md', md: 'lg' }} py="sm" borderTop="1px solid" borderColor="border.subtle">
      <HStack spacing="xs">
        <LiveDot intent={view.isServerOnline ? 'working' : 'danger'} size="sm" />
        <Text fontSize="12px" color="ink.muted">
          {view.isServerOnline ? 'Live' : 'Server offline: as it last reported'}
        </Text>
      </HStack>
      <Text fontSize="12px" color="ink.faint">
        {view.log.searchLine || pluralize('line', view.log.lineCount, true)}
      </Text>
    </HStack>
  )
}
