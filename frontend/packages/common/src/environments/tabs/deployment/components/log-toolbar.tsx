import { HStack } from '@chakra-ui/react'
import { SearchInput, Text } from '@blacksmith/ui-kit'
import type { LogSearchModel } from '../hooks/use-log-search'
import { LogCopyDownload } from './log-copy-download'

interface Props {
  log: LogSearchModel
  /** On the page over a framed log: no rules of its own, lined up with the page's title. */
  isOnPage?: boolean
}

/** Above a log: find lines in it, copy it, download it. */
export function LogToolbar({ log, isOnPage = false }: Props) {
  const rules = isOnPage
    ? { px: 0, pt: 0 }
    : { px: 'lg', borderTop: '1px solid', borderBottom: '1px solid', borderColor: 'border.subtle' }
  return (
    <HStack spacing="sm" py="sm" wrap="wrap" {...rules}>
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
