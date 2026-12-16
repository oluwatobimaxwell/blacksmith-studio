import { HStack } from '@chakra-ui/react'
import { Flex, PillGroup, SearchInput } from '@blacksmith/ui-kit'
import type { LogLevelFilter } from '../hooks/use-log-search'
import type { RuntimeViewModel } from '../hooks/use-runtime-view'
import { logLevelOptions } from '../utils/log-level-options'
import { LogCopyDownload } from './log-copy-download'
import { ServiceFilter } from './service-filter'

/** Over a running deploy's logs: which service's, each in its colour with how many lines it printed; which lines by
 *  how they read; finding one; and copying or downloading them. */
export function RuntimeLogsBar({ view }: { view: RuntimeViewModel }) {
  const { log } = view
  return (
    <Flex
      direction="column"
      gap="sm"
      px={{ base: 'md', md: 'lg' }}
      py="md"
      borderBottom="1px solid"
      borderColor="border.subtle"
    >
      {view.serviceOptions.length > 2 && (
        <ServiceFilter
          options={view.serviceOptions}
          services={view.services}
          value={view.service}
          onChange={view.setService}
        />
      )}
      <Flex direction={{ base: 'column', md: 'row' }} gap="sm" align={{ base: 'stretch', md: 'center' }}>
        <PillGroup<LogLevelFilter>
          options={logLevelOptions(log.levelCounts)}
          value={log.level}
          onChange={log.setLevel}
          size="sm"
          ariaLabel="Which lines"
        />
        <HStack spacing="sm" flex={1} justify={{ md: 'flex-end' }}>
          <SearchInput
            size="sm"
            maxW={{ md: '280px' }}
            placeholder="Find in the logs"
            value={log.search}
            onChange={(event) => log.setSearch(event.target.value)}
            onClear={() => log.setSearch('')}
          />
          <LogCopyDownload log={log} />
        </HStack>
      </Flex>
    </Flex>
  )
}
