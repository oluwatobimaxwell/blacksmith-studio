import { HStack } from '@chakra-ui/react'
import { SearchInput, Text } from '@blacksmith/ui-kit'
import type { LogSearchModel } from '../hooks/use-log-search'
import { LogCopyDownload } from './log-copy-download'

/** Above a log: find lines in it, copy it, download it. */
export function LogToolbar({ log }: { log: LogSearchModel }) {
  return (
    <HStack
      spacing="sm"
      px="lg"
      py="sm"
      borderTop="1px solid"
      borderBottom="1px solid"
      borderColor="border.subtle"
      wrap="wrap"
    >
      <SearchInput
        size="sm"
        maxW="280px"
        placeholder="Find in the log"
        value={log.search}
        onChange={(event) => log.setSearch(event.target.value)}
        onClear={() => log.setSearch('')}
      />
      <Text fontSize="12px" color="ink.faint" flex={1}>
        {log.searchLine}
      </Text>
      <LogCopyDownload log={log} />
    </HStack>
  )
}
